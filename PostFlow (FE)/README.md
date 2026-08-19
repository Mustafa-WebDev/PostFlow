# Post Flow — Enterprise AI Content & Campaign Automation Platform

**Post Flow** is a high-performance visual post composition and AI DAG execution engine built for modern creators, growth managers, and digital marketing teams.

## Key Features

- 🎨 **Visual Canvas Editor**: Connect input nodes (Title, Tagline, Image Reference, Color Theme, CTA, Hashtags, Target Platform) into directed execution graphs.
- ⚡ **Automated Execution Pipeline**: Assembles structured campaign prompts, runs OpenRouter prompt optimization, and renders high-quality AI visuals via Cloudflare Workers API.
- 🌗 **Adaptive Theme System**: Seamless Light and Dark mode support with persistent preference.
- 🔐 **Secure User Workflows**: MongoDB integration for saving, retrieving, and managing campaign workflows under authenticated user accounts.

## Tech Stack

- **Frontend**: React 19, TypeScript, Vite, Lucide Icons
- **Backend API**: Node.js, Express, MongoDB (Mongoose), JWT Authentication
- **AI Integrations**: OpenRouter LLM API & Cloudflare Workers AI Image Generation

## Getting Started

```bash
# Install dependencies
npm install

# Run backend API server
npm run server

# Run frontend development server
npm run dev
```
