import axios from "axios";

const API_URL = import.meta.env.VITE_BASE_URL;

// Helper function to get auth headers
const getAuthHeaders = () => {
  const token = localStorage.getItem('token');
  return {
    Authorization: `Bearer ${token}`,
  };
};

// Create a new quiz session
export const createSession = async (quizId, batchId = null) => {
  const response = await axios.post(
    `${API_URL}/sessions`,
    { quizId, batchId },
    { 
      headers: getAuthHeaders(),
      withCredentials: true 
    }
  );
  return response.data;
};

// Get session by code (for students joining)
export const getSessionByCode = async (code) => {
  const response = await axios.get(`${API_URL}/sessions/code/${code}`);
  return response.data;
};

// Get active sessions for teacher
export const getActiveSessions = async () => {
  const response = await axios.get(`${API_URL}/sessions/active`, {
    headers: getAuthHeaders(),
    withCredentials: true,
  });
  return response.data;
};

// Get all sessions for teacher
export const getAllSessions = async () => {
  const response = await axios.get(`${API_URL}/sessions/all`, {
    headers: getAuthHeaders(),
    withCredentials: true,
  });
  return response.data;
};

// Get session participants
export const getSessionParticipants = async (sessionId) => {
  const response = await axios.get(`${API_URL}/sessions/${sessionId}/participants`, {
    headers: getAuthHeaders(),
    withCredentials: true,
  });
  return response.data;
};

// End session
export const endSession = async (sessionId) => {
  const response = await axios.post(
    `${API_URL}/sessions/${sessionId}/end`,
    {},
    { 
      headers: getAuthHeaders(),
      withCredentials: true 
    }
  );
  return response.data;
};

// Get session results
export const getSessionResults = async (sessionId) => {
  const response = await axios.get(`${API_URL}/sessions/${sessionId}/results`, {
    headers: getAuthHeaders(),
    withCredentials: true,
  });
  return response.data;
};

// Generate QR code for session
export const generateQRCode = async (sessionId) => {
  const response = await axios.get(`${API_URL}/sessions/${sessionId}/qrcode`, {
    headers: getAuthHeaders(),
    withCredentials: true,
  });
  return response.data;
};
