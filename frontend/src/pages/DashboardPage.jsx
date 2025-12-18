import { useState, useEffect } from "react";
import {
  getAuth,
  getRoadmap,
  updateStudentProfile,
  getStudentProfile,
  uploadResume,
  listResumes,
  getResumeDetail,
} from "../api";

const ROLE_OPTIONS = [
  { key: "full_stack_developer", label: "Full Stack Developer" },
  { key: "backend_developer", label: "Backend Developer" },
  { key: "frontend_developer", label: "Frontend Developer" },
  { key: "data_scientist", label: "Data Scientist" },
  { key: "ml_engineer", label: "ML Engineer" },
];

export default function DashboardPage() {
  const [targetRole, setTargetRole] = useState("full_stack_developer");
  const [roadmap, setRoadmap] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const [skillsInput, setSkillsInput] = useState("");
  const [savingSkills, setSavingSkills] = useState(false);

  const [resumeFile, setResumeFile] = useState(null);
  const [uploadingResume, setUploadingResume] = useState(false);
  const [resumes, setResumes] = useState([]);
  const [selectedResumeDetail, setSelectedResumeDetail] = useState(null);

  const auth = getAuth();

  // Load profile skills + resume list on mount
  useEffect(() => {
    async function fetchProfileAndResumes() {
      if (!auth.userId) return;

      try {
        // Load profile
        const profile = await getStudentProfile(auth.userId);
        if (profile.skills) {
          setSkillsInput(profile.skills);
        }
      } catch (err) {
        // ignore if profile doesn't exist yet
      }

      try {
        // Load resumes list
        const resList = await listResumes(auth.userId);
        setResumes(resList);
      } catch (err) {
        // ignore for now
      }
    }

    fetchProfileAndResumes();
  }, [auth.userId]);

  async function handleGenerateRoadmap() {
    setError("");
    setRoadmap(null);

    if (!auth.userId) {
      setError("Please log in first.");
      return;
    }

    try {
      setLoading(true);
      const data = await getRoadmap(auth.userId, targetRole);
      setRoadmap(data);
    } catch (err) {
      setError(err.response?.data?.detail || "Failed to fetch roadmap");
    } finally {
      setLoading(false);
    }
  }

  async function handleSaveSkills() {
    setError("");
    if (!auth.userId) {
      setError("Please log in first.");
      return;
    }
    try {
      setSavingSkills(true);
      await updateStudentProfile(auth.userId, { skills: skillsInput });
    } catch (err) {
      setError(err.response?.data?.detail || "Failed to save skills");
    } finally {
      setSavingSkills(false);
    }
  }

  async function handleUploadResume() {
    setError("");
    if (!auth.userId) {
      setError("Please log in first.");
      return;
    }
    if (!resumeFile) {
      setError("Please choose a resume file first.");
      return;
    }

    try {
      setUploadingResume(true);
      await uploadResume(auth.userId, resumeFile);
      // refresh resumes
      const resList = await listResumes(auth.userId);
      setResumes(resList);
      setSelectedResumeDetail(null);
    } catch (err) {
      setError(err.response?.data?.detail || "Failed to upload resume");
    } finally {
      setUploadingResume(false);
    }
  }

  async function handleViewResumeDetail(resumeId) {
    setError("");
    try {
      const detail = await getResumeDetail(resumeId);
      setSelectedResumeDetail(detail);
    } catch (err) {
      setError(err.response?.data?.detail || "Failed to fetch resume detail");
    }
  }

  return (
    <div style={{ maxWidth: "800px" }}>
      <h2>Student Dashboard</h2>

      {auth.userId ? (
        <p>
          Logged in as <strong>User #{auth.userId}</strong> ({auth.role})
        </p>
      ) : (
        <p style={{ color: "red" }}>Not logged in. Go to Login first.</p>
      )}

      {/* MY SKILLS SECTION */}
      <div style={{ marginTop: "16px" }}>
        <h3>My Skills</h3>
        <p style={{ fontSize: "0.9rem" }}>
          Enter your skills as comma-separated values (example:{" "}
          <em>html, css, javascript, react</em>)
        </p>

        <textarea
          rows={3}
          style={{ width: "100%" }}
          value={skillsInput}
          onChange={(e) => setSkillsInput(e.target.value)}
          placeholder="e.g. python, react, sql"
        />

        <button
          onClick={handleSaveSkills}
          disabled={savingSkills}
          style={{ marginTop: "8px" }}
        >
          {savingSkills ? "Saving..." : "Save Skills"}
        </button>
      </div>

      {/* RESUME UPLOAD SECTION */}
      <div style={{ marginTop: "24px" }}>
        <h3>My Resumes</h3>
        <p style={{ fontSize: "0.9rem" }}>
          Upload your latest resume (PDF or TXT). The system will extract skills
          and use it for your roadmap.
        </p>

        <input
          type="file"
          onChange={(e) => setResumeFile(e.target.files?.[0] || null)}
        />
        <button
          onClick={handleUploadResume}
          disabled={uploadingResume}
          style={{ marginLeft: "8px" }}
        >
          {uploadingResume ? "Uploading..." : "Upload Resume"}
        </button>

        {resumes.length > 0 ? (
          <div style={{ marginTop: "12px" }}>
            <h4>Uploaded Resumes</h4>
            <ul>
              {resumes.map((r) => (
                <li key={r.id}>
                  {r.original_filename}{" "}
                  <button
                    onClick={() => handleViewResumeDetail(r.id)}
                    style={{ marginLeft: "8px" }}
                  >
                    View Details
                  </button>
                </li>
              ))}
            </ul>
          </div>
        ) : (
          <p style={{ fontSize: "0.9rem", marginTop: "8px" }}>
            No resumes uploaded yet.
          </p>
        )}

        {selectedResumeDetail && (
          <div
            style={{
              marginTop: "12px",
              padding: "8px",
              border: "1px solid #ccc",
              borderRadius: "4px",
            }}
          >
            <h4>Resume Details</h4>
            <p>
              <strong>File:</strong> {selectedResumeDetail.original_filename}
            </p>
            <p>
              <strong>Detected Skills:</strong>{" "}
              {selectedResumeDetail.skills
                ? selectedResumeDetail.skills.join(", ")
                : "None detected"}
            </p>
            <p>
              <strong>ATS Score:</strong>{" "}
              {selectedResumeDetail.ats_score ?? "N/A"}
            </p>
            <p>
              <strong>Parsed Preview:</strong>
            </p>
            <pre
              style={{
                maxHeight: "150px",
                overflow: "auto",
                background: "#f7f7f7",
                padding: "8px",
                fontSize: "0.8rem",
              }}
            >
              {selectedResumeDetail.parsed_text_preview || "No text available"}
            </pre>
          </div>
        )}
      </div>

      {/* ROADMAP SECTION */}
      <div style={{ marginTop: "24px" }}>
        <h3>Career Roadmap</h3>
        <div>
          <label>
            Target Role:{" "}
            <select
              value={targetRole}
              onChange={(e) => setTargetRole(e.target.value)}
            >
              {ROLE_OPTIONS.map((r) => (
                <option key={r.key} value={r.key}>
                  {r.label}
                </option>
              ))}
            </select>
          </label>

          <button
            style={{ marginLeft: "8px" }}
            onClick={handleGenerateRoadmap}
            disabled={loading}
          >
            {loading ? "Generating..." : "Generate Roadmap"}
          </button>
        </div>

        {error && <p style={{ color: "red", marginTop: "8px" }}>{error}</p>}

        {roadmap && (
          <div style={{ marginTop: "16px" }}>
            <h4>Roadmap for {targetRole}</h4>
            <p>
              <strong>Current Skills:</strong>{" "}
              {roadmap.current_skills?.join(", ") || "None detected"}
            </p>
            <p>
              <strong>Target Skills:</strong>{" "}
              {roadmap.target_skills?.join(", ")}
            </p>
            <p>
              <strong>Missing Skills:</strong>{" "}
              {roadmap.missing_skills?.join(", ") || "None 🎉"}
            </p>

            <div style={{ marginTop: "12px" }}>
              <h5>30 Days Plan</h5>
              <ul>
                {roadmap.roadmap["30_days"].map((s) => (
                  <li key={s}>{s}</li>
                ))}
              </ul>

              <h5>60 Days Plan</h5>
              <ul>
                {roadmap.roadmap["60_days"].map((s) => (
                  <li key={s}>{s}</li>
                ))}
              </ul>

              <h5>90 Days Plan</h5>
              <ul>
                {roadmap.roadmap["90_days"].map((s) => (
                  <li key={s}>{s}</li>
                ))}
              </ul>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
