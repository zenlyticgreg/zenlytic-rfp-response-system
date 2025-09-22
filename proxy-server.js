const express = require('express');
const { createProxyMiddleware } = require('http-proxy-middleware');
const cors = require('cors');
require('dotenv').config();

const app = express();
const PORT = 3001;

// Enable CORS for all routes
app.use(cors());

// Proxy middleware for Notion API
app.use('/api/notion', createProxyMiddleware({
  target: 'https://api.notion.com',
  changeOrigin: true,
  pathRewrite: {
    '^/api/notion': '', // remove /api/notion from the path
  },
  onProxyReq: (proxyReq, req, res) => {
    // Add Notion API headers
    const apiKey = process.env.REACT_APP_NOTION_API_KEY;
    console.log('Using API key:', apiKey ? `${apiKey.substring(0, 10)}...` : 'NOT FOUND');
    proxyReq.setHeader('Notion-Version', '2022-06-28');
    proxyReq.setHeader('Authorization', `Bearer ${apiKey}`);
  },
  onError: (err, req, res) => {
    console.error('Proxy error:', err);
    res.status(500).json({ error: 'Proxy error' });
  }
}));

app.listen(PORT, () => {
  console.log(`Notion proxy server running on http://localhost:${PORT}`);
  console.log('API Key loaded:', !!process.env.REACT_APP_NOTION_API_KEY);
  console.log('API Key length:', process.env.REACT_APP_NOTION_API_KEY ? process.env.REACT_APP_NOTION_API_KEY.length : 0);
});
