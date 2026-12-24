import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Alert,
  Box,
  Button,
  Chip,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Divider,
  IconButton,
  MenuItem,
  Stack,
  TextField,
  Tooltip,
  Typography,
} from "@mui/material";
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
      { accessorKey: "questionnaireName", header: "Questionnaire", size: 200 },
      { accessorKey: "recipientEmail", header: "Email", size: 220 },
      {
        accessorKey: "selectedLanguage",
        header: "Language",
        size: 110,
        Cell: ({ cell }) => (
          <Chip label={(cell.getValue<string>() || "").toUpperCase()} size="small" />
        ),
      },
      {
        accessorKey: "emailStatus",
        header: "Email Status",
        size: 120,
        Cell: ({ cell }) => (
          <Chip label={cell.getValue<string>() || "—"} size="small" variant="outlined" />
        ),
      },
      {
        accessorKey: "submissionStatus",
        header: "Status",
        size: 120,
        Cell: ({ cell }) => (
          <Chip
            label={cell.getValue<string>()}
            size="small"
            color={cell.getValue<string>() === "SUBMITTED" ? "success" : "default"}
          />
        ),
      },
      { accessorKey: "submittedAt", header: "Submitted At", size: 180 },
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

      <Dialog open={detailOpen} onClose={() => setDetailOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle>Feedback Submission Details</DialogTitle>
        <DialogContent dividers>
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
              <Typography variant="body2" color="text.secondary">
                Email: {detail.recipientEmail} | Language: {detail.selectedLanguage?.toUpperCase()}
              </Typography>
              <Divider />
              {(detail.hierarchy || []).map((node, idx) => (
                <Box key={node.questionId} sx={{ p: 1.5, bgcolor: "action.hover", borderRadius: 1 }}>
                  <Typography variant="body2" sx={{ fontWeight: 600 }}>
                    {idx + 1}. {node.question}
                  </Typography>
                  <Typography variant="body2" sx={{ mt: 0.5 }}>
                    {node.answerValue || "—"}
                  </Typography>
                </Box>
              ))}
            </Stack>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDetailOpen(false)}>Close</Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
