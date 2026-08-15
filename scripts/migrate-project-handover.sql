-- Project Handover Approval Mechanism Migration Script
-- Note: Do NOT execute on DB automatically. Execute manually in Supabase SQL editor.

CREATE TABLE IF NOT EXISTS project_handover_requests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id UUID NOT NULL REFERENCES projeler(id) ON DELETE CASCADE,
  from_user_id TEXT NOT NULL,
  to_user_id TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending', -- pending | accepted | rejected | cancelled | expired
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  expires_at TIMESTAMPTZ NOT NULL DEFAULT (NOW() + INTERVAL '7 days'),
  responded_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_handover_requests_project_status
  ON project_handover_requests (project_id, status);

CREATE INDEX IF NOT EXISTS idx_handover_requests_to_user
  ON project_handover_requests (to_user_id, status);

ALTER TABLE project_handover_requests ENABLE ROW LEVEL SECURITY;
