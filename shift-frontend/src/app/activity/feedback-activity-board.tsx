import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Alert,
  Box,
  Button,
  Chip,
  Divider,
  IconButton,
  MenuItem,
  Stack,
  TextField,
  Tooltip,
  Typography,
} from "@mui/material";
import Drawer from "../../components/Drawer";
import RefreshIcon from "@mui/icons-material/Refresh";
import VisibilityIcon from "@mui/icons-material/Visibility";
import type { MRT_ColumnDef, MRT_PaginationState } from "material-react-table";
import Table from "../../components/Table";
import {
  getFeedbackActivityApi,
  getFeedbackSubmissionDetailApi,
  parseFeedbackError,
} from "../feedback-api";
import type { FeedbackActivity, FeedbackSubmissionDetail } from "../../types/feedback";

export default function FeedbackActivityBoard() {
  const [rows, setRows] = useState<FeedbackActivity[]>([]);
  const [rowCount, setRowCount] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [pagination, setPagination] = useState<MRT_PaginationState>({
    pageIndex: 0,
    pageSize: 10,
  });

  const [search, setSearch] = useState("");
  const [language, setLanguage] = useState("");
  const [submissionStatus, setSubmissionStatus] = useState("");

  const [detailOpen, setDetailOpen] = useState(false);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detail, setDetail] = useState<FeedbackSubmissionDetail | null>(null);

  const loadActivity = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const { data } = await getFeedbackActivityApi({
        search: search.trim() || undefined,
        language: language || undefined,
        submissionStatus: submissionStatus || undefined,
        page: pagination.pageIndex,
        size: pagination.pageSize,
      });
      setRows(data.content || []);
      setRowCount(data.totalElements || 0);
    } catch (err) {
      setError(parseFeedbackError(err, "Failed to load feedback activity."));
    } finally {
      setLoading(false);
    }
  }, [search, language, submissionStatus, pagination.pageIndex, pagination.pageSize]);

  useEffect(() => {
    void loadActivity();
  }, [loadActivity]);

  const handleViewDetail = async (submissionId: number) => {
    setDetailOpen(true);
    setDetailLoading(true);
    setDetail(null);
    try {
      const { data } = await getFeedbackSubmissionDetailApi(submissionId);
      setDetail(data);
    } catch {
      setDetail(null);
    } finally {
      setDetailLoading(false);
    }
  };

  const columns = useMemo<MRT_ColumnDef<FeedbackActivity>[]>(
    () => [
      {
        accessorKey: "respondentName",
        header: "Respondent Name",
        size: 180,
        Cell: ({ cell }) => cell.getValue<string>() || "—",
      },
      {
        accessorKey: "mobileNumber",
        header: "Mobile Number",
        size: 150,
        Cell: ({ cell }) => cell.getValue<string>() || "—",
      },
      { accessorKey: "recipientEmail", header: "Email Address", size: 220 },
      { accessorKey: "questionnaireName", header: "Questionnaire Name", size: 200 },
      {
        accessorKey: "selectedLanguage",
        header: "Selected Language",
        size: 130,
        Cell: ({ cell }) => (
          <Chip label={(cell.getValue<string>() || "").toUpperCase()} size="small" />
        ),
      },
      {
        accessorKey: "submissionStatus",
        header: "Submission Status",
        size: 140,
        Cell: ({ cell }) => (
          <Chip
            label={cell.getValue<string>() || "SUBMITTED"}
            size="small"
            color={cell.getValue<string>() === "SUBMITTED" ? "success" : "default"}
          />
        ),
      },
      {
        accessorKey: "submittedAt",
        header: "Submitted At",
        size: 190,
        Cell: ({ cell }) => {
          const raw = cell.getValue<string>();
          if (!raw) return "—";
          const normalized = /[Z+-]\d{2}:?\d{2}$|Z$/i.test(raw) ? raw : `${raw}Z`;
          const date = new Date(normalized);
          if (Number.isNaN(date.getTime())) return raw;
          return new Intl.DateTimeFormat("en-IN", {
            day: "2-digit",
            month: "short",
            year: "numeric",
            hour: "2-digit",
            minute: "2-digit",
            hour12: true,
          }).format(date);
        },
      },
    ],
    []
  );

  return (
    <Box sx={{ p: 2 }}>
      <Stack direction="row" sx={{ mb: 2, justifyContent: "space-between", alignItems: "center" }}>
        <Box>
          <Typography variant="h5" sx={{ fontWeight: 700 }}>
            Feedback Activity
          </Typography>
          <Typography variant="body2" color="text.secondary">
            View feedback responses submitted via email invitations.
          </Typography>
        </Box>
        <Tooltip title="Refresh">
          <IconButton onClick={() => loadActivity()}>
            <RefreshIcon />
          </IconButton>
        </Tooltip>
      </Stack>

      <Stack direction={{ xs: "column", sm: "row" }} spacing={1.5} sx={{ mb: 2 }}>
        <TextField
          label="Search (email or questionnaire)"
          size="small"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          sx={{ minWidth: 240 }}
        />
        <TextField
          select
          label="Language"
          size="small"
          value={language}
          onChange={(e) => setLanguage(e.target.value)}
          sx={{ minWidth: 140 }}
        >
          <MenuItem value="">All</MenuItem>
          <MenuItem value="en">English</MenuItem>
          <MenuItem value="hi">Hindi</MenuItem>
        </TextField>
        <TextField
          select
          label="Status"
          size="small"
          value={submissionStatus}
          onChange={(e) => setSubmissionStatus(e.target.value)}
          sx={{ minWidth: 150 }}
        >
          <MenuItem value="">All</MenuItem>
          <MenuItem value="SUBMITTED">SUBMITTED</MenuItem>
        </TextField>
      </Stack>

      {error && (
        <Alert severity="error" sx={{ mb: 2 }}>
          {error}
        </Alert>
      )}

      <Table<FeedbackActivity>
        data={rows}
        columns={columns}
        loading={loading}
        getRowId={(row) => String(row.submissionId)}
        enableRowActions
        renderRowActions={(row) => (
          <Tooltip title="View Submission">
            <IconButton
              size="small"
              color="primary"
              onClick={() => handleViewDetail(row.submissionId)}
            >
              <VisibilityIcon fontSize="small" />
            </IconButton>
          </Tooltip>
        )}
        serverSide={{
          rowCount,
          pagination,
          onPaginationChange: setPagination,
        }}
      />

      <Drawer
        open={detailOpen}
        onClose={() => setDetailOpen(false)}
        title="Feedback Submission Details"
        footer={
          <Stack direction="row" spacing={1} sx={{ justifyContent: "flex-end" }}>
            <Button variant="contained" color="error" onClick={() => setDetailOpen(false)}>
              CLOSE
            </Button>
          </Stack>
        }
      >
          {detailLoading ? (
            <Typography variant="body2">Loading...</Typography>
          ) : !detail ? (
            <Typography variant="body2" color="error">
              Could not load submission details.
            </Typography>
          ) : (
            <Stack spacing={1.5}>
              <Typography variant="subtitle1" sx={{ fontWeight: 600 }}>
                {detail.questionnaireName}
              </Typography>
              <Stack spacing={0.5}>
                <Typography variant="body2">
                  <strong>Respondent Name:</strong> {detail.respondentName || "—"}
                </Typography>
                <Typography variant="body2">
                  <strong>Mobile Number:</strong> {detail.mobileNumber || "—"}
                </Typography>
                <Typography variant="body2">
                  <strong>Email Address:</strong> {detail.recipientEmail}
                </Typography>
                <Typography variant="body2">
                  <strong>Selected Language:</strong> {detail.selectedLanguage?.toUpperCase()} |{" "}
                  <strong>Status:</strong> {detail.submissionStatus || "SUBMITTED"} |{" "}
                  <strong>Submitted At:</strong>{" "}
                  {detail.submittedAt
                    ? (() => {
                        const normalized = /[Z+-]\d{2}:?\d{2}$|Z$/i.test(detail.submittedAt)
                          ? detail.submittedAt
                          : `${detail.submittedAt}Z`;
                        const d = new Date(normalized);
                        return Number.isNaN(d.getTime())
                          ? detail.submittedAt
                          : new Intl.DateTimeFormat("en-IN", {
                              day: "2-digit",
                              month: "short",
                              year: "numeric",
                              hour: "2-digit",
                              minute: "2-digit",
                              hour12: true,
                            }).format(d);
                      })()
                    : "—"}
                </Typography>
              </Stack>
              <Divider />
              {(detail.hierarchy || []).map((node, idx) => {
                const hasAnswer = (qNode: typeof node): boolean =>
                  Boolean(qNode.answerValue?.trim()) ||
                  (qNode.subQuestions || []).some((sub) => hasAnswer(sub));

                const renderNode = (qNode: typeof node, label: string, depth = 0): React.ReactNode => {
                  if (depth > 0 && !hasAnswer(qNode)) return null;
                  const answeredSubs = (qNode.subQuestions || []).filter((sub) => hasAnswer(sub));
                  return (
                    <Box
                      key={qNode.questionId}
                      sx={{
                        p: 1.5,
                        ml: depth * 2,
                        mt: depth > 0 ? 1 : 0,
                        bgcolor: depth === 0 ? "action.hover" : "background.paper",
                        borderRadius: 1,
                        borderLeft: depth > 0 ? "3px solid" : undefined,
                        borderColor: depth > 0 ? "primary.main" : undefined,
                      }}
                    >
                      <Typography variant="body2" sx={{ fontWeight: 600 }}>
                        {label}. {qNode.question}
                      </Typography>
                      <Typography variant="body2" sx={{ mt: 0.5 }}>
                        {qNode.answerValue || "—"}
                      </Typography>
                      {answeredSubs.map((sub, sIdx) =>
                        renderNode(sub, `${label}.${sIdx + 1}`, depth + 1)
                      )}
                    </Box>
                  );
                };
                return renderNode(node, `${idx + 1}`);
              })}
            </Stack>
          )}
      </Drawer>
    </Box>
  );
}
