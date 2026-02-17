import axios from "axios";

const API_URL = import.meta.env.VITE_BASE_URL;

// Helper function to get auth headers
const getAuthHeaders = () => {
  const token = localStorage.getItem('token');
  return {
    Authorization: `Bearer ${token}`,
  };
};

// Create a new batch
export const createBatch = async (name, description, studentCount) => {
  const response = await axios.post(
    `${API_URL}/batches`,
    { name, description, studentCount },
    { 
      headers: getAuthHeaders(),
      withCredentials: true 
    }
  );
  return response.data;
};

// Get all batches for teacher
export const getBatches = async () => {
  const response = await axios.get(`${API_URL}/batches`, {
    headers: getAuthHeaders(),
    withCredentials: true,
  });
  return response.data;
};

// Get batch by ID
export const getBatchById = async (batchId) => {
  const response = await axios.get(`${API_URL}/batches/${batchId}`, {
    headers: getAuthHeaders(),
    withCredentials: true,
  });
  return response.data;
};

// Update batch
export const updateBatch = async (batchId, name, description, studentCount) => {
  const response = await axios.put(
    `${API_URL}/batches/${batchId}`,
    { name, description, studentCount },
    { 
      headers: getAuthHeaders(),
      withCredentials: true 
    }
  );
  return response.data;
};

// Delete batch
export const deleteBatch = async (batchId) => {
  const response = await axios.delete(`${API_URL}/batches/${batchId}`, {
    headers: getAuthHeaders(),
    withCredentials: true,
  });
  return response.data;
};
