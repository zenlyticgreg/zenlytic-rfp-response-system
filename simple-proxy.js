const express = require('express');
const cors = require('cors');
require('dotenv').config();

const app = express();
const PORT = 3001;

// Enable CORS for all routes
app.use(cors());
app.use(express.json());

// Proxy all requests to Notion API
app.use('/api/notion', async (req, res) => {
  const apiKey = process.env.REACT_APP_NOTION_API_KEY;
  
  if (!apiKey) {
    return res.status(500).json({ error: 'API key not configured' });
  }

  try {
    // Extract the path after /api/notion
    const notionPath = req.path.replace('/api/notion', '');
    const notionUrl = `https://api.notion.com${notionPath}`;
    
    console.log(`Proxying ${req.method} ${notionUrl}`);
    
    const response = await fetch(notionUrl, {
      method: req.method,
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Notion-Version': '2022-06-28',
        'Content-Type': 'application/json',
        ...req.headers
      },
      body: req.method !== 'GET' ? JSON.stringify(req.body) : undefined
    });

    const data = await response.json();
    res.status(response.status).json(data);
  } catch (error) {
    console.error('Proxy error:', error);
    res.status(500).json({ error: 'Proxy error: ' + error.message });
  }
});

app.listen(PORT, () => {
  console.log(`Simple Notion proxy server running on http://localhost:${PORT}`);
  console.log('API Key loaded:', !!process.env.REACT_APP_NOTION_API_KEY);
});
