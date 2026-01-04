# Scalable Secure Real-Time Chat Application

A production-ready ChatGPT-like web application built with modern web technologies, featuring real-time messaging, file attachments, and enterprise-grade security.

## Features

- 🤖 **AI-Powered Chat** - Integration with OpenAI's GPT-4o-mini model for intelligent conversations
- 💬 **Real-Time Messaging** - Instant message streaming and delivery
- 📎 **File Attachments** - Support for images, PDFs, and text files with automatic extraction
- 🔐 **Secure Authentication** - User authentication and authorization
- 💾 **Persistent Storage** - Chat history and conversation management with Supabase
- 🎨 **Modern UI** - Responsive design with dark mode support using Tailwind CSS and Shadcn UI
- ⚡ **High Performance** - Built with React, TypeScript, and Vite for optimal performance

## Prerequisites

Before running this application, ensure you have:

- Node.js (v16 or higher)
- npm or yarn package manager
- OpenAI API key (from https://platform.openai.com)
- Supabase project (for database and authentication)

## Configuration

### OpenAI API Key Setup

This application requires a valid OpenAI API key to function. To set up:

1. **Create/Purchase API Key**:
   - Visit [OpenAI Platform](https://platform.openai.com/api-keys)
   - Create a new API key or use an existing one
   - Ensure you have available API credits/quota

2. **Configure the Application**:
   - Open `src/lib/supabase.ts`
   - Replace the `OPENAI_API_KEY` variable with your own API key
   - Ensure the key has appropriate permissions for chat completion

3. **Monitor Usage**:
   - Regularly check your usage at https://platform.openai.com/account/usage/overview
   - Set spending limits to avoid unexpected charges

### Authentication Setup

To enable Google and GitHub authentication:

1. Configure OAuth2 credentials in your Supabase project
2. Update authentication settings in `src/components/modals/AuthModal.tsx`
3. Add your OAuth application IDs to the environment configuration

## Installation & Setup

```bash
# Install dependencies
npm install

# Run development server
npm run dev

# Build for production
npm run build

# Preview production build
npm run preview
```

## Project Structure

```
src/
├── components/          # React components
│   ├── chat/           # Chat interface components
│   ├── modals/         # Modal dialogs
│   └── ui/             # Reusable UI components
├── contexts/           # React context providers
├── hooks/              # Custom React hooks
├── lib/                # Utility libraries and configurations
├── pages/              # Page components
└── types/              # TypeScript type definitions
```

## Technology Stack

- **Frontend**: React, TypeScript, Tailwind CSS, Shadcn UI
- **Backend**: Supabase (PostgreSQL)
- **AI**: OpenAI API (GPT-4o-mini)
- **Build Tool**: Vite
- **State Management**: React Hooks

## API Integration

### OpenAI Streaming

The application uses OpenAI's streaming API for real-time chat responses:

- Model: `gpt-4o-mini`
- Streaming: Enabled for immediate user feedback
- Max Tokens: 2000 (configurable)
- Temperature: 0.7 (configurable)

## Database Schema

The application uses Supabase PostgreSQL with the following main tables:

- `conversations` - Chat conversation metadata
- `messages` - Individual messages and responses
- `message_attachments` - File attachments associated with messages
- `users` - User profile information

## Security Considerations

- API keys are stored securely and not exposed in client-side code
- All database operations use RLS (Row Level Security)
- User authentication required for data persistence
- File uploads are validated and stored securely

## Important Notes

⚠️ **API Key Management**: 
- The included OpenAI API key may have reached its usage quota
- Users deploying this application must provide their own API key
- Never commit API keys to version control

⚠️ **Authentication**:
- OAuth2 authentication (Google/GitHub) is currently disabled
- Users must implement their own OAuth configuration to enable these features

## Support & Contribution

For issues, questions, or contributions, please visit the project repository and create an issue or pull request.

Thank you for using this application! 🚀