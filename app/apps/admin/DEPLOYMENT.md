# Admin App Deployment Guide

## Vercel Deployment

### Prerequisites
- Vercel account
- GitHub repository with your code
- Environment variables from your development setup

### Environment Variables Required

Add these environment variables in your Vercel project settings:

#### Clerk Authentication
```
NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY=pk_test_your_key_here
CLERK_SECRET_KEY=sk_test_your_secret_here
NEXT_PUBLIC_CLERK_SIGN_IN_URL=/auth/sign-in
NEXT_PUBLIC_CLERK_SIGN_UP_URL=/auth/sign-up
NEXT_PUBLIC_CLERK_AFTER_SIGN_IN_URL=/dashboard
NEXT_PUBLIC_CLERK_AFTER_SIGN_UP_URL=/dashboard
```

#### Supabase Configuration
```
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_anon_key_here
SUPABASE_SERVICE_ROLE_KEY=your_service_role_key_here
```

#### Mux Configuration
```
MUX_TOKEN_ID=your_mux_token_id
MUX_TOKEN_SECRET=your_mux_token_secret
```

#### ImageKit Configuration (if used)
```
NEXT_PUBLIC_IMAGEKIT_ENDPOINT=https://ik.imagekit.io/your_imagekit_id
IMAGEKIT_PRIVATE_KEY=private_your_private_key_here
IMAGEKIT_PUBLIC_KEY=public_your_public_key_here
```

#### Sentry Configuration (optional)
```
NEXT_PUBLIC_SENTRY_ORG=your_sentry_org
NEXT_PUBLIC_SENTRY_PROJECT=your_sentry_project
NEXT_PUBLIC_SENTRY_DSN=https://your_dsn@sentry.io/project_id
NEXT_PUBLIC_SENTRY_DISABLED=false
```

#### Environment
```
NODE_ENV=production
```

### Deployment Steps

1. **Push to GitHub**: Ensure your code is pushed to a GitHub repository

2. **Import Project to Vercel**:
   - Go to [vercel.com](https://vercel.com)
   - Click "New Project"
   - Import your GitHub repository
   - Select the `apps/admin` directory as the root directory

3. **Configure Build Settings**:
   - Framework Preset: Next.js
   - Root Directory: `apps/admin`
   - Build Command: `cd ../.. && npx turbo build --filter=admin`
   - Output Directory: `.next`
   - Install Command: `cd ../.. && pnpm install`

4. **Set Environment Variables**:
   - In your Vercel project dashboard
   - Go to Settings → Environment Variables
   - Add all the variables listed above

5. **Deploy**:
   - Click "Deploy"
   - Wait for the build to complete

### Post-Deployment

1. **Test the deployment**:
   - Visit your Vercel URL
   - Test authentication with Clerk
   - Test API endpoints
   - Test media uploads with Mux

2. **Configure Custom Domain** (optional):
   - In Vercel project settings
   - Go to Domains
   - Add your custom domain
   - Update DNS records as instructed

### Troubleshooting

#### Build Issues
- Ensure all dependencies are properly installed
- Check that the monorepo structure is correctly configured
- Verify that the workspace package references are resolved

#### Runtime Issues
- Check environment variables are correctly set
- Verify API endpoints are working
- Check Vercel function logs for errors

#### Authentication Issues
- Ensure Clerk URLs are updated for production
- Update Clerk dashboard with your production domain
- Verify redirect URLs are correct

### Monitoring

- Use Vercel Analytics for performance monitoring
- Configure Sentry for error tracking (if enabled)
- Monitor API function execution times
