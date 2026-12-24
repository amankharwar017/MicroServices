import { useEffect, useMemo, useState } from "react";
import { Alert, Box, Button, Chip, IconButton, Stack, Tooltip, Typography } from "@mui/material";
import AddIcon from "@mui/icons-material/Add";
import EditIcon from "@mui/icons-material/Edit";
import DeleteIcon from "@mui/icons-material/Delete";
import EmailIcon from "@mui/icons-material/Email";
import QuizIcon from "@mui/icons-material/Quiz";
import RefreshIcon from "@mui/icons-material/Refresh";
import type { MRT_ColumnDef } from "material-react-table";
import { useDispatch, useSelector } from "react-redux";
import Swal from "sweetalert2";
import Table from "../../components/Table";
import type { AppDispatch, RootState } from "../../redux/store";
import { fetchQuestionnaires, removeQuestionnaire } from "../../redux/feedbackSlice";
import type { Questionnaire } from "../../types/feedback";
import QuestionnaireDialog from "./questionnaire-add-form";
import QuestionBuilderDialog from "./question-builder-dialog";
import EmailDistributionDialog from "./email-distribution-dialog";

export default function FeedbackManagement() {
  const dispatch = useDispatch<AppDispatch>();
  const { questionnaires, loading, error } = useSelector((state: RootState) => state.feedback);

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingQuestionnaire, setEditingQuestionnaire] = useState<Questionnaire | null>(null);
  const [builderQuestionnaire, setBuilderQuestionnaire] = useState<Questionnaire | null>(null);
  const [emailQuestionnaire, setEmailQuestionnaire] = useState<Questionnaire | null>(null);

  useEffect(() => {
    void dispatch(fetchQuestionnaires());
  }, [dispatch]);

  const handleDelete = async (q: Questionnaire) => {
    const result = await Swal.fire({
      title: "Delete Questionnaire?",
      text: `Are you sure you want to delete "${q.questionnaireName}"?`,
      icon: "warning",
      showCancelButton: true,
      confirmButtonColor: "#d32f2f",
      confirmButtonText: "Delete",
    });

    if (result.isConfirmed) {
      try {
        await dispatch(removeQuestionnaire(q.id)).unwrap();
        Swal.fire("Deleted", "Questionnaire deleted successfully.", "success");
      } catch (err) {
        Swal.fire("Error", typeof err === "string" ? err : "Failed to delete.", "error");
      }
    }
  };

  const columns = useMemo<MRT_ColumnDef<Questionnaire>[]>(
    () => [
      { accessorKey: "questionnaireCode", header: "Code", size: 130 },
      { accessorKey: "questionnaireName", header: "Questionnaire Name", size: 220 },
      {
        accessorKey: "languages",
        header: "Languages",
        size: 130,
        Cell: ({ cell }) => (
          <Stack direction="row" spacing={0.5}>
            {(cell.getValue<string[]>() || []).map((lang) => (
              <Chip key={lang} label={lang.toUpperCase()} size="small" variant="outlined" />
            ))}
          </Stack>
        ),
      },
      { accessorKey: "responseMode", header: "Mode", size: 150 },
      {
        accessorKey: "status",
        header: "Status",
        size: 110,
        Cell: ({ cell }) => (
          <Chip
            label={cell.getValue<boolean>() ? "Active" : "Inactive"}
            size="small"
            color={cell.getValue<boolean>() ? "success" : "default"}
          />
        ),
      },
      { accessorKey: "startDate", header: "Start Date", size: 120 },
      { accessorKey: "endDate", header: "End Date", size: 120 },
    ],
    []
  );

  return (
    <Box sx={{ p: 2 }}>
      <Stack direction="row" sx={{ mb: 2, justifyContent: "space-between", alignItems: "center" }}>
        <Box>
          <Typography variant="h5" sx={{ fontWeight: 700 }}>
            Feedback Management
          </Typography>
          <Typography variant="body2" color="text.secondary">
            Create questionnaires, build questions, and send feedback invitations via email.
          </Typography>
        </Box>
        <Stack direction="row" spacing={1}>
          <Tooltip title="Refresh">
            <IconButton onClick={() => dispatch(fetchQuestionnaires())}>
              <RefreshIcon />
            </IconButton>
          </Tooltip>
          <Button
            variant="contained"
            startIcon={<AddIcon />}
            onClick={() => {
              setEditingQuestionnaire(null);
              setDialogOpen(true);
            }}
          >
            Add Questionnaire
          </Button>
        </Stack>
      </Stack>

      {error && (
        <Alert severity="error" sx={{ mb: 2 }}>
          {error}
        </Alert>
      )}

      <Table<Questionnaire>
        data={questionnaires}
        columns={columns}
        loading={loading}
        getRowId={(row) => String(row.id)}
        enableRowActions
        renderRowActions={(row) => (
          <Stack direction="row" spacing={0.5}>
            <Tooltip title="Send via Email">
              <IconButton
                size="small"
                color="primary"
                onClick={() => setEmailQuestionnaire(row)}
              >
                <EmailIcon fontSize="small" />
              </IconButton>
            </Tooltip>
            <Tooltip title="Build Questions">
              <IconButton
                size="small"
                color="secondary"
                onClick={() => setBuilderQuestionnaire(row)}
              >
                <QuizIcon fontSize="small" />
              </IconButton>
            </Tooltip>
            <Tooltip title="Edit">
              <IconButton
                size="small"
                color="info"
                onClick={() => {
                  setEditingQuestionnaire(row);
                  setDialogOpen(true);
                }}
              >
                <EditIcon fontSize="small" />
              </IconButton>
            </Tooltip>
            <Tooltip title="Delete">
              <IconButton size="small" color="error" onClick={() => handleDelete(row)}>
                <DeleteIcon fontSize="small" />
              </IconButton>
            </Tooltip>
          </Stack>
        )}
      />

      <QuestionnaireDialog
        open={dialogOpen}
        onClose={() => setDialogOpen(false)}
        questionnaire={editingQuestionnaire}
      />

      <QuestionBuilderDialog
        open={Boolean(builderQuestionnaire)}
        onClose={() => setBuilderQuestionnaire(null)}
        questionnaire={builderQuestionnaire}
      />

      <EmailDistributionDialog
        open={Boolean(emailQuestionnaire)}
        onClose={() => setEmailQuestionnaire(null)}
        questionnaire={emailQuestionnaire}
      />
    </Box>
  );
}
