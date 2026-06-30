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
    // Get upload ID from query parameters
    const { searchParams } = new URL(request.url);
    const uploadId = searchParams.get('uploadId');

    if (!uploadId) {
      return Response.json(
        { error: 'Upload ID is required' },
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

    console.log(`Checking status for upload ID: ${uploadId}`);

    // Make request to Mux API to check upload status
    const response = await fetch(`https://api.mux.com/video/v1/uploads/${uploadId}`, {
      method: 'GET',
      headers: {
        'Authorization': `Basic ${credentials}`
      }
    });

    console.log('Mux status API response status:', response.status);

    if (!response.ok) {
      const errorText = await response.text();
      console.error('Mux status API error details:', {
        status: response.status,
        statusText: response.statusText,
        body: errorText
      });
      
      return Response.json(
        { 
          error: `Failed to check upload status: ${response.status} ${response.statusText}`,
          details: errorText
        },
        { status: response.status }
      );
    }

    const statusData = await response.json();
    console.log('Mux status API response:', statusData);
    
    // Extract relevant status information
    const upload = statusData.data;
    
    return Response.json({
      status: upload.status,
      asset_id: upload.asset_id,
      error: upload.error
    });

  } catch (error) {
    console.error('Error checking Mux upload status:', {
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
