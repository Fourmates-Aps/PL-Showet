import { auth } from '@clerk/nextjs/server';

export async function POST() {
  // Verify user authentication
  const { userId } = await auth();
  
  if (!userId) {
    return Response.json(
      { error: 'Unauthorized - Authentication required' },
      { status: 401 }
    );
  }

  try {
    // Check for required environment variables
    const muxTokenId = process.env.MUX_TOKEN_ID;
    const muxTokenSecret = process.env.MUX_TOKEN_SECRET;

    console.log('Environment check:', {
      hasTokenId: !!muxTokenId,
      hasTokenSecret: !!muxTokenSecret,
      tokenIdLength: muxTokenId?.length || 0,
      tokenSecretLength: muxTokenSecret?.length || 0
    });

    if (!muxTokenId || !muxTokenSecret) {
      console.error('Missing MUX credentials:', {
        MUX_TOKEN_ID: !!muxTokenId,
        MUX_TOKEN_SECRET: !!muxTokenSecret
      });
      return Response.json(
        { error: 'Server configuration error - Missing MUX credentials' },
        { status: 500 }
      );
    }

    // Create the request payload.
    // Every asset gets BOTH a public and a signed playback id: free content streams
    // the public id (no token); premium content streams the signed id and has its
    // public id revoked (see /api/mux-backfill). Store both ids on the content row.
    const payload = {
      cors_origin: "*",
      new_asset_settings: {
        playback_policy: ["public", "signed"],
        video_quality: "plus",
        // Also produce a downloadable `audio.m4a` alongside the HLS stream.
        // Podcast apps cannot read HLS, so an RSS <enclosure> needs a real file;
        // this makes every future upload feed-ready with no extra step. Purely
        // additive — the app keeps streaming HLS exactly as before. Works for
        // video episodes too: Mux extracts their audio track. Served at
        // https://stream.mux.com/<PLAYBACK_ID>/audio.m4a (type audio/mp4).
        // Note: static_renditions and the deprecated mp4_support are mutually
        // exclusive; we use neither elsewhere, so there is no conflict.
        static_renditions: [{ resolution: "audio-only" }]
      }
    };

    console.log('Request payload:', JSON.stringify(payload, null, 2));

    // Create Basic Auth header
    const credentials = btoa(`${muxTokenId}:${muxTokenSecret}`);

    console.log('Making request to Mux API...');

    // Make request to Mux API
    const response = await fetch('https://api.mux.com/video/v1/uploads', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Basic ${credentials}`
      },
      body: JSON.stringify(payload)
    });

    console.log('Mux API response status:', response.status);

    if (!response.ok) {
      const errorText = await response.text();
      console.error('Mux API error details:', {
        status: response.status,
        statusText: response.statusText,
        headers: Object.fromEntries(response.headers.entries()),
        body: errorText
      });
      
      return Response.json(
        { 
          error: `Failed to create upload URL: ${response.status} ${response.statusText}`,
          details: errorText
        },
        { status: response.status }
      );
    }

    const uploadData = await response.json();
    console.log('Mux API success response:', uploadData);
    
    // Validate response structure
    if (!uploadData.data || !uploadData.data.url) {
      console.error('Invalid response structure from Mux API:', uploadData);
      return Response.json(
        { error: 'Invalid response from Mux API' },
        { status: 500 }
      );
    }
    
    // Return the upload URL and ID
    return Response.json({
      uploadUrl: uploadData.data.url,
      uploadId: uploadData.data.id
    });

  } catch (error) {
    console.error('Error creating Mux upload URL:', {
      message: error instanceof Error ? error.message : 'Unknown error',
      stack: error instanceof Error ? error.stack : undefined,
      error
    });
    return Response.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
