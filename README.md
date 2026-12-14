This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.

Production builds use https://jmendiola-backend.onrender.com by default. Set NEXT_PUBLIC_API_URL in .env.development.local to http://localhost:4000 for local development. An explicit empty value disables API calls. Set FRONTEND_ORIGIN on Render to the exact public frontend origin without a trailing slash.

Anyone can register at /admin with email verification. Only accounts with the admin role in MongoDB can view analytics. Standard users can sign in and check access again after promotion.
Forgot password uses a separate email verification code. Email-only login is
also available. The /admin/session server route forwards requests to the API,
then stores its seven-day JWT in an HttpOnly cookie. Sign out revokes the session.
Keep AWS credentials and OTP_SECRET on Render. No new Vercel secret is needed.

Visitors can send messages from Contact. Admins can open /admin and choose
Inbox to read messages and reply using their email client. The inbox uses
the existing session cookie through /admin/session?view=inbox. Deploy the
updated backend before the frontend. No additional Vercel secrets are needed.
