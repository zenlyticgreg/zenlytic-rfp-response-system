# GitBook Integration Setup Guide

## Overview

The RFP Response System now supports comprehensive GitBook workspace integration that fetches all pages and content from your GitBook spaces using the GitBook API, making them available as knowledge sources for AI responses.

## Features

- ✅ **Full API Integration**: Uses GitBook API for direct content access
- ✅ **Real-time Content**: Fetches latest content from GitBook spaces
- ✅ **Structured Data**: Organizes content by page with titles and metadata
- ✅ **Search Capabilities**: Search across all GitBook content
- ✅ **AI Integration**: All GitBook content is included in Claude context
- ✅ **Automatic Updates**: Content stays current with your documentation

## Setup Instructions

### 1. Get GitBook API Key

1. Go to [GitBook Developer Settings](https://developer.gitbook.com/)
2. Navigate to "Personal Access Tokens"
3. Click "Create new token"
4. Fill in the token details:
   - **Name**: RFP Response System
   - **Description**: Integration for RFP response system
   - **Scopes**: Select "Read" permissions for spaces and content
5. Click "Create token"
6. Copy the generated token (starts with `gb_`)

### 2. Configure Environment Variables

Add your GitBook API key to the `.env` file:

```bash
REACT_APP_GITBOOK_API_KEY=gb_your_gitbook_api_key_here
```

### 3. Add GitBook Workspace

1. Open the RFP Response System
2. In the left panel, find "GitBook Workspaces" section
3. Click "+ Add Workspace"
4. Paste your GitBook space URL (e.g., `https://docs.zenlytic.com`)
5. Click "Sync Workspace"

## Supported GitBook Content Types

The integration extracts content from:

- **Text blocks** (paragraphs, headings)
- **Lists** (bulleted and numbered)
- **Code blocks**
- **Quotes and callouts**
- **Tables** (basic text extraction)
- **Nested content** (subpages and collections)

## URL Formats Supported

- `https://docs.zenlytic.com` - Public GitBook space
- `https://your-org.gitbook.io/space-name` - GitBook.io spaces
- `https://app.gitbook.com/space/space-id` - Direct space URLs
- `space-id` - Direct space ID

## API Features

### Content Access
- **Full Page Content**: Complete text extraction from all pages
- **Hierarchical Structure**: Maintains page relationships and nesting
- **Metadata**: Page titles, URLs, last updated dates
- **Search**: Search across all content in a space

### Real-time Updates
- **Live Sync**: Content is fetched fresh each time
- **No Caching**: Always gets the latest version
- **Change Detection**: Automatically reflects documentation updates

## Integration with Claude

GitBook content is automatically included in Claude's context when answering questions:

1. **Context Building**: All GitBook pages are added to the context
2. **Citation Support**: GitBook content can be cited in responses
3. **Source Verification**: Citations are matched to GitBook pages
4. **Search Integration**: Claude can search and reference specific GitBook content

## Troubleshooting

### Common Issues

**"GitBook API key not configured"**
- Ensure `REACT_APP_GITBOOK_API_KEY` is set in your `.env` file
- Restart the development server after adding the key

**"Failed to fetch GitBook workspace"**
- Check that the URL is a valid GitBook space
- Verify the API key has correct permissions
- Ensure the space is accessible with your API key

**"No pages found"**
- The space might be empty or private
- Check that your API key has access to the space
- Verify the space URL is correct

### API Rate Limits

GitBook API has rate limits:
- **Free tier**: 100 requests per hour
- **Pro tier**: 1000 requests per hour
- **Enterprise**: Higher limits

If you hit rate limits, wait before syncing again.

## Security Considerations

- **API Key Security**: Never commit API keys to version control
- **Environment Variables**: Use `.env` files for local development
- **Production**: Use secure environment variable management
- **Permissions**: Use minimal required permissions for API keys

## Advanced Configuration

### Custom Space Processing

You can customize how spaces are processed by modifying the `gitbookService.ts` file:

```typescript
// Custom content extraction
private extractTextFromContent(content: any): string {
  // Add your custom logic here
}
```

### Search Configuration

Configure search behavior in the `useGitBook` hook:

```typescript
const searchSpace = useCallback(async (spaceId: string, query: string) => {
  // Customize search parameters
  const results = await gitbookService.searchSpace(spaceId, query, {
    limit: 100, // Increase search results
    includeContent: true // Include full content in search
  });
}, []);
```

## Support

For issues with GitBook integration:

1. Check the browser console for error messages
2. Verify API key configuration
3. Test with a simple GitBook space first
4. Check GitBook API status and rate limits

The GitBook integration provides a powerful way to keep your RFP responses up-to-date with your latest documentation automatically.
