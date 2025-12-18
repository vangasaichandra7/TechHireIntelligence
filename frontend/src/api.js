import axios from "axios";

// Adjust if your backend runs on a different host/port
const API_BASE_URL = "http://127.0.0.1:8000/api/v1";

export const api = axios.create({
  baseURL: API_BASE_URL,
});

// Simple auth helper (fake JWT for now)
let authState = {
  token: null,
  userId: null,
  role: null,
};

export function setAuth({ token, userId, role }) {
  authState = { token, userId, role };
}

export function getAuth() {
  return authState;
}

// ---- AUTH ----
export async function registerUser(data) {
  const res = await api.post("/auth/register", data);
  return res.data;
}

export async function loginUser(data) {
  const res = await api.post("/auth/login", data);
  return res.data;
}

// ---- STUDENT ----
export async function getRoadmap(userId, targetRole) {
  const res = await api.post(`/student/roadmap/${userId}`, {
    target_role: targetRole,
  });
  return res.data;
}

// ---- STUDENT PROFILE ----
export async function updateStudentProfile(userId, profileData) {
  const res = await api.post(`/student/profile/${userId}`, profileData);
  return res.data;
}

export async function getStudentProfile(userId) {
  const res = await api.get(`/student/profile/${userId}`);
  return res.data;
}

// ---- RESUME ----
export async function uploadResume(userId, file) {
  const formData = new FormData();
  formData.append("file", file);

  const res = await api.post(`/resume/upload/${userId}`, formData, {
    headers: {
      "Content-Type": "multipart/form-data",
    },
  });
  return res.data;
}

export async function listResumes(userId) {
  const res = await api.get(`/resume/list/${userId}`);
  return res.data;
}

export async function getResumeDetail(resumeId) {
  const res = await api.get(`/resume/detail/${resumeId}`);
  return res.data;
}

// ---- INTERVIEW COACH ----
export async function fetchInterviewQuestions(role, interviewType) {
  const res = await api.get("/interview/questions", {
    params: { role, interview_type: interviewType },
  });
  return res.data;
}

export async function evaluateInterviewAnswer(payload) {
  const res = await api.post("/interview/evaluate", payload);
  return res.data;
}
