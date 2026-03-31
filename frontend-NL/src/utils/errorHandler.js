// frontend/src/utils/errorHandler.js
import api from './api';

class ErrorHandler {
  constructor() {
    this.errorListeners = [];
    this.api = api;
  }

  // Register a listener for errors
  addListener(callback) {
    this.errorListeners.push(callback);
    return () => {
      this.errorListeners = this.errorListeners.filter(cb => cb !== callback);
    };
  }

  // Notify all listeners
  notify(error, context = {}) {
    const errorInfo = {
      message: error.message || 'An unknown error occurred',
      status: error.response?.status,
      data: error.response?.data,
      url: error.config?.url,
      method: error.config?.method,
      timestamp: new Date().toISOString(),
      ...context
    };

    console.error('Error caught:', errorInfo);

    this.errorListeners.forEach(listener => {
      try {
        listener(errorInfo);
      } catch (e) {
        console.error('Error in error listener:', e);
      }
    });

    return errorInfo;
  }

  // Handle API errors specifically
  handleApiError(error, customMessage = null) {
    let userMessage = customMessage || 'An error occurred. Please try again.';
    
    if (error.response) {
      switch (error.response.status) {
        case 400:
          userMessage = error.response.data?.error || 'Invalid request. Please check your input.';
          break;
        case 401:
          userMessage = 'Your session has expired. Please log in again.';
          break;
        case 403:
          userMessage = 'You do not have permission to perform this action.';
          break;
        case 404:
          userMessage = 'The requested resource was not found.';
          break;
        case 429:
          userMessage = 'Too many requests. Please wait a moment and try again.';
          break;
        case 500:
          userMessage = 'A server error occurred. Our team has been notified.';
          break;
        default:
          userMessage = error.response.data?.error || userMessage;
      }
    } else if (error.request) {
      userMessage = 'Unable to connect to the server. Please check your internet connection.';
    }

    return {
      userMessage,
      technical: error.message,
      status: error.response?.status,
      data: error.response?.data
    };
  }

  // Show error in UI (toast, alert, etc.) - to be implemented by UI component
  showError(message, type = 'error') {
    // Dispatch custom event that UI can listen for
    window.dispatchEvent(new CustomEvent('app-error', {
      detail: { message, type }
    }));
  }

  // Log error to monitoring service (Sentry, etc.)
  logToService(errorInfo) {
    // In production, send to Sentry or similar
    if (import.meta.env.PROD) {
      // Example: Sentry.captureException(errorInfo);
    }
  }
}

export default new ErrorHandler();