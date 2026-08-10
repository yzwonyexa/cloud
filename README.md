# Private Cloud V2

Single-account private file manager for Vercel.

## Features

- One account only; no registration
- Private Vercel Blob storage
- Multi-file upload
- Drag and drop
- Upload progress
- Search
- Folder support through path prefixes
- Rename
- Delete
- Download
- Image/video/PDF preview
- Sort by name/date/size
- Dark mode
- Responsive UI

## Local setup

1. Install Node.js.
2. Run `npm install`.
3. Copy `.env.example` to `.env.local`.
4. Fill in the environment variables.
5. Run `npm run dev`.

## Vercel

Create a Vercel Blob store and connect it to the project. Add:

- ADMIN_USERNAME
- ADMIN_PASSWORD
- AUTH_SECRET (32+ random characters)
- BLOB_READ_WRITE_TOKEN

Do not commit `.env.local`.

## Important

This project intentionally has no registration endpoint and no user database. The only account is the credential configured in environment variables.
