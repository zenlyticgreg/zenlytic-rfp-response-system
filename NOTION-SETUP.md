# Notion Integration Setup Guide

## Overview

The RFP Response System now supports comprehensive Notion workspace integration that fetches all pages and sub-pages from your Notion workspace, making them available as knowledge sources for AI responses.

## Features

- ✅ **Full Workspace Sync**: Fetches all pages from a Notion workspace
- ✅ **Content Extraction**: Extracts text content from all Notion blocks
- ✅ **Real-time Updates**: Syncs latest content from Notion
- ✅ **Structured Data**: Organizes content by page with titles and metadata
- ✅ **AI Integration**: All Notion content is included in AI context

## Setup Instructions

### 1. Get Notion API Key

1. Go to [Notion Developers](https://www.notion.so/my-integrations)
2. Click "New integration"
3. Fill in the integration details:
   - **Name**: RFP Response System
   - **Logo**: (optional)
   - **Associated workspace**: Select your workspace
4. Click "Submit"
5. Copy the "Internal Integration Token" (starts with `secret_`)

### 2. Configure Environment Variables

Add your Notion API key to the `.env` file:

```bash
REACT_APP_NOTION_API_KEY=secret_your_notion_api_key_here
```

### 3. Share Pages with Integration

For each page you want to access:

1. Open the Notion page
2. Click "Share" in the top right
3. Click "Invite" and search for your integration name
4. Select "Can read" permissions
5. Click "Invite"

**Important**: You must share each page individually with the integration.

### 4. Add Notion Workspace

1. Open the RFP Response System
2. In the left panel, find "Notion Workspaces" section
3. Click "+ Add Workspace"
4. Paste your Notion workspace URL (e.g., `https://www.notion.so/zenlytics/Security-Homepage-6b8833be227a437a8f846f9cd5c896e4`)
5. Click "Sync Workspace"

## Supported Notion Content Types

The integration extracts content from:

- **Text blocks** (paragraphs, headings)
- **Lists** (bulleted and numbered)
- **Code blocks**
- **Quotes**
- **Callouts**
- **Tables** (basic text extraction)

## URL Formats Supported

- `https://www.notion.so/workspace/Page-Title-32characterid`
- `https://www.notion.so/32characterid`
- `https://workspace.notion.site/32characterid`

## Example Usage

### Your Notion URL
```
https://www.notion.so/zenlytics/Security-Homepage-6b8833be227a437a8f846f9cd5c896e4?source=copy_link
```

### What Gets Synced
- Security Homepage (main page)
- All sub-pages in the workspace
- All content from each page
- Page titles and metadata
- Last edited timestamps

### AI Context
When you ask questions, the AI will have access to:
```
Notion Workspace: Security Homepage (15 pages)

--- Security Homepage ---
[Full content of the main page]

--- SOC2 Compliance ---
[Full content of SOC2 page]

--- Incident Response Plan ---
[Full content of incident response page]

... (all other pages)
```

## Troubleshooting

### "Notion API key not configured"
- Check that `REACT_APP_NOTION_API_KEY` is set in `.env`
- Restart the development server after adding the key

### "Failed to fetch Notion workspace"
- Verify the URL format is correct
- Ensure the page is shared with your integration
- Check that the API key has access to the workspace

### "No pages found"
- Make sure you've shared individual pages with the integration
- Check that the integration has "Can read" permissions
- Verify the workspace URL is accessible

### Content not appearing in AI responses
- Check that the workspace was successfully synced
- Look for error messages in the browser console
- Verify the Notion pages contain text content (not just images)

## Security Notes

- The Notion API key is stored in environment variables
- Content is fetched client-side (not stored on external servers)
- All data remains in your browser/application
- API key should be kept secure and not committed to version control

## API Rate Limits

- Notion API has rate limits (3 requests per second)
- Large workspaces may take time to sync
- Consider syncing during off-peak hours for large workspaces

## Support

For issues with Notion integration:
1. Check browser console for error messages
2. Verify API key and permissions
3. Test with a simple Notion page first
4. Check Notion API status at [status.notion.so](https://status.notion.so)
