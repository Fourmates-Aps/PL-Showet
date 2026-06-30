import { auth } from '@clerk/nextjs/server';

export async function GET(request: Request) {
  // Verify user authentication
  const { userId } = await auth();
  
  if (!userId) {
    return Response.json(
      { error: 'Unauthorized - Authentication required' },
      { status: 401 }
    );
  }

  try {
    // Get asset ID from query parameters
    const { searchParams } = new URL(request.url);
    const assetId = searchParams.get('assetId');

    if (!assetId) {
      return Response.json(
        { error: 'Asset ID is required' },
        { status: 400 }
      );
    }

    // Check for required environment variables
    const muxTokenId = process.env.MUX_TOKEN_ID;
    const muxTokenSecret = process.env.MUX_TOKEN_SECRET;

    if (!muxTokenId || !muxTokenSecret) {
      console.error('Missing MUX credentials');
      return Response.json(
        { error: 'Server configuration error - Missing MUX credentials' },
        { status: 500 }
      );
    }

    // Create Basic Auth header
    const credentials = btoa(`${muxTokenId}:${muxTokenSecret}`);

    console.log(`Getting asset details for asset ID: ${assetId}`);

    // Make request to Mux API to get asset details
    const response = await fetch(`https://api.mux.com/video/v1/assets/${assetId}`, {
      method: 'GET',
      headers: {
        'Authorization': `Basic ${credentials}`
      }
    });

    console.log('Mux asset API response status:', response.status);

    if (!response.ok) {
      const errorText = await response.text();
      console.error('Mux asset API error details:', {
        status: response.status,
        statusText: response.statusText,
        body: errorText
      });
      
      return Response.json(
        { 
          error: `Failed to get asset details: ${response.status} ${response.statusText}`,
          details: errorText
        },
        { status: response.status }
      );
    }

    const assetData = await response.json();
    console.log('Mux asset API response:', assetData);
    
    // Extract playback IDs from the asset
    const asset = assetData.data;
    const playbackIds = asset.playback_ids || [];
    
    return Response.json({
      asset_id: asset.id,
      status: asset.status,
      playback_ids: playbackIds,
      duration: asset.duration,
      // Return the first public playback ID if available
      playback_id: playbackIds.find((p: any) => p.policy === 'public')?.id || playbackIds[0]?.id
    });

  } catch (error) {
    console.error('Error getting Mux asset details:', {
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
