# Voltrek Frontend

React-based frontend application for the Voltrek EV Charging Station platform.

## Features

- **Interactive Map** - View charging stations on an interactive map using Leaflet
- **Station Search** - Find charging stations by location and filters
- **Route Planning** - Plan routes with charging stops
- **User Authentication** - Login and registration system
- **Real-time Status** - View live charging station availability
- **Responsive Design** - Works on desktop and mobile devices

## Tech Stack

- **React 18** - Modern React with hooks
- **Material-UI** - Component library for consistent UI
- **React Router** - Client-side routing
- **Leaflet** - Interactive maps
- **Vite** - Fast build tool and dev server

## Quick Start

### Prerequisites
- Node.js 16+
- npm or yarn

### Installation

1. **Install dependencies:**
```bash
npm install
```

2. **Configure environment:**
```bash
# Edit .env with your API endpoints
```

3. **Start development server:**
```bash
npm run dev
```

4. **Open browser:**
Navigate to `http://localhost:3000`

## Environment Variables

Create a `.env` file in the root directory:

```env
# API Configuration
REACT_APP_API_BASE_URL=http://localhost:5000/api
REACT_APP_OCM_API_KEY=your_open_charge_map_api_key
```

## Available Scripts

- `npm run dev` - Start development server
- `npm run build` - Build for production
- `npm run preview` - Preview production build
- `npm test` - Run tests
- `npm run test:watch` - Run tests in watch mode
- `npm run test:coverage` - Run tests with coverage

## Project Structure

```
src/
├── components/          # Reusable UI components
├── pages/               # Page components
├── services/            # API and business logic
├── shared/              # Shared components
├── styles/              # CSS and styling
└── utils/               # Utility functions
```