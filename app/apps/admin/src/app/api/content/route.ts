import { auth } from '@clerk/nextjs/server';
import { createClient } from '@supabase/supabase-js';
import { publicContentRowSchema } from 'auth/supabase/database.schemas';
import { NextRequest, NextResponse } from 'next/server';

// Create Supabase client with service role key for server-side operations
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SECRET_KEY;

if (!supabaseUrl || !supabaseServiceKey) {
  throw new Error('Missing Supabase environment variables');
}

const supabaseAdmin = createClient(supabaseUrl, supabaseServiceKey);

export async function POST(request: NextRequest) {
  try {
    // Verify user authentication
    const { userId } = await auth();
    
    if (!userId) {
      return NextResponse.json(
        { error: 'Unauthorized - Authentication required' },
        { status: 401 }
      );
    }

    const body = await request.json();
    
    // Convert 'none' collection to null
    const processedData = {
      ...body,
      collection: body.collection === 'none' ? null : body.collection
    };

    // Perform upsert operation with service role privileges
    const { data, error } = await supabaseAdmin
      .from('content')
      .upsert(processedData, {
        onConflict: 'id',
        ignoreDuplicates: false
      })
      .select()
      .single();

    if (error) {
      console.error('Error upserting content:', error);
      return NextResponse.json(
        { error: `Failed to save content: ${error.message}` },
        { status: 500 }
      );
    }

    // Parse and validate the returned data
    const validatedData = publicContentRowSchema.parse(data);

    return NextResponse.json({ 
      success: true, 
      data: validatedData 
    });

  } catch (error) {
    console.error('API Error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

export async function PUT(request: NextRequest) {
  // Reuse the same logic for PUT requests
  return POST(request);
}

export async function DELETE(request: NextRequest) {
  try {
    // Verify user authentication
    const { userId } = await auth();
    
    if (!userId) {
      return NextResponse.json(
        { error: 'Unauthorized - Authentication required' },
        { status: 401 }
      );
    }

    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');

    if (!id) {
      return NextResponse.json(
        { error: 'Content ID is required' },
        { status: 400 }
      );
    }

    // Delete the content using service role privileges
    const { error } = await supabaseAdmin
      .from('content')
      .delete()
      .eq('id', parseInt(id));

    if (error) {
      console.error('Error deleting content:', error);
      return NextResponse.json(
        { error: `Failed to delete content: ${error.message}` },
        { status: 500 }
      );
    }

    return NextResponse.json({ 
      success: true, 
      message: 'Content deleted successfully' 
    });

  } catch (error) {
    console.error('API Error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
