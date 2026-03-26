import '@ant-design/v5-patch-for-react-19';
import React from 'react';
import ReactDOM from 'react-dom/client';
import { QueryClientProvider } from '@tanstack/react-query';
import { BrowserRouter } from 'react-router-dom';
import App from './App';
import ErrorBoundary from './components/ErrorBoundary';
import { SocketProvider } from './context/SocketProvider';
import { ThemeProvider } from './context/ThemeContext';
import { SidebarContextProvider } from './context/SidebarContext';
import { AuthProvider } from './context/authContext';
import { queryClient } from './query/queryClient';
import 'antd/dist/reset.css';



import './index.css';

const rootElement = document.getElementById('root');

if (rootElement) {
  ReactDOM.createRoot(rootElement).render(
    <React.StrictMode>
      <ErrorBoundary>
        <QueryClientProvider client={queryClient}>
          <ThemeProvider>
          <SidebarContextProvider>
            <BrowserRouter>
              <AuthProvider>
                <SocketProvider>
                  <App />
                </SocketProvider>
              </AuthProvider>
            </BrowserRouter>
          </SidebarContextProvider>
        </ThemeProvider>
        </QueryClientProvider>
      </ErrorBoundary>
    </React.StrictMode>
  );
}
