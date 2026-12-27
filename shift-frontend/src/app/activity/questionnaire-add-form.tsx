import { useEffect, useState } from "react";
import {
  Button,
  Checkbox,
  FormControlLabel,
  Grid,
  MenuItem,
  Stack,
  TextField,
} from "@mui/material";
import Drawer from "../../components/Drawer";
import Swal from "sweetalert2";
import { useDispatch } from "react-redux";
import type { AppDispatch } from "../../redux/store";
import { createQuestionnaire, updateQuestionnaire } from "../../redux/feedbackSlice";
import type { Questionnaire, QuestionnaireRequest } from "../../types/feedback";

interface QuestionnaireDialogProps {
  open: boolean;
  onClose: () => void;
  questionnaire?: Questionnaire | null;
}

const LANGUAGE_OPTIONS = [
  { code: "en", label: "English (en)" },
  { code: "hi", label: "Hindi (hi)" },
];

const RESPONSE_MODES = ["ALL_QUESTIONS", "SECTION_BY_SECTION"];

export default function QuestionnaireDialog({ open, onClose, questionnaire }: QuestionnaireDialogProps) {
  const dispatch = useDispatch<AppDispatch>();
  const [saving, setSaving] = useState(false);

  const [form, setForm] = useState<QuestionnaireRequest>({
    questionnaireName: "",
    questionnaireCode: "",
    description: "",
    languages: ["en"],
    status: true,
    startDate: "",
    endDate: "",
    responseMode: "ALL_QUESTIONS",
    allowSingleSubmission: true,
  });

  useEffect(() => {
    if (questionnaire) {
      setForm({
        questionnaireName: questionnaire.questionnaireName,
        questionnaireCode: questionnaire.questionnaireCode,
        description: questionnaire.description || "",
        languages: questionnaire.languages?.length ? questionnaire.languages : ["en"],
        status: questionnaire.status,
        startDate: questionnaire.startDate || "",
        endDate: questionnaire.endDate || "",
        responseMode: questionnaire.responseMode || "ALL_QUESTIONS",
        allowSingleSubmission: questionnaire.allowSingleSubmission,
      });
    } else {
      setForm({
        questionnaireName: "",
        questionnaireCode: "",
        description: "",
        languages: ["en"],
        status: true,
        startDate: "",
        endDate: "",
        responseMode: "ALL_QUESTIONS",
        allowSingleSubmission: true,
      });
    }
  }, [questionnaire, open]);

  const toggleLanguage = (code: string) => {
    setForm((prev) => {
      const exists = prev.languages.includes(code);
      const next = exists ? prev.languages.filter((l) => l !== code) : [...prev.languages, code];
      return { ...prev, languages: next.length ? next : [code] };
    });
  };

  const handleSubmit = async () => {
    if (!form.questionnaireName.trim() || !form.questionnaireCode.trim()) {
      Swal.fire("Validation", "Questionnaire Name and Code are required.", "warning");
      return;
    }

    setSaving(true);
    try {
      const payload: QuestionnaireRequest = {
        ...form,
        startDate: form.startDate || undefined,
        endDate: form.endDate || undefined,
      };
      if (questionnaire) {
        await dispatch(updateQuestionnaire({ id: questionnaire.id, dto: payload })).unwrap();
        Swal.fire("Success", "Questionnaire updated successfully.", "success");
      } else {
        await dispatch(createQuestionnaire(payload)).unwrap();
        Swal.fire("Success", "Questionnaire created successfully.", "success");
      }
      onClose();
    } catch (err) {
      Swal.fire("Error", typeof err === "string" ? err : "Failed to save questionnaire.", "error");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Drawer
      open={open}
      onClose={onClose}
      title={questionnaire ? "Edit Questionnaire" : "Add Questionnaire"}
      footer={
        <Stack direction="row" spacing={1} sx={{ justifyContent: "flex-end" }}>
          <Button variant="contained" color="error" onClick={onClose} disabled={saving}>
            CANCEL
          </Button>
          <Button variant="contained" onClick={handleSubmit} disabled={saving}>
            {saving ? "Saving..." : questionnaire ? "Update" : "Create"}
          </Button>
        </Stack>
      }
    >
      <Grid container spacing={2} sx={{ mt: 0.5 }}>
          <Grid size={{ xs: 12, sm: 6 }}>
            <TextField
              label="Questionnaire Name *"
              fullWidth
              size="small"
              value={form.questionnaireName}
              onChange={(e) => setForm({ ...form, questionnaireName: e.target.value })}
            />
          </Grid>
          <Grid size={{ xs: 12, sm: 6 }}>
            <TextField
              label="Questionnaire Code *"
              fullWidth
              size="small"
              value={form.questionnaireCode}
              onChange={(e) => setForm({ ...form, questionnaireCode: e.target.value })}
            />
          </Grid>
          <Grid size={{ xs: 12 }}>
            <TextField
              label="Description"
              fullWidth
              size="small"
              multiline
              rows={2}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
            />
          </Grid>
          <Grid size={{ xs: 12, sm: 6 }}>
            <TextField
              label="Start Date"
              type="date"
              fullWidth
              size="small"
              slotProps={{ inputLabel: { shrink: true } }}
              value={form.startDate}
              onChange={(e) => setForm({ ...form, startDate: e.target.value })}
            />
          </Grid>
          <Grid size={{ xs: 12, sm: 6 }}>
            <TextField
              label="End Date"
              type="date"
              fullWidth
              size="small"
              slotProps={{ inputLabel: { shrink: true } }}
              value={form.endDate}
              onChange={(e) => setForm({ ...form, endDate: e.target.value })}
            />
          </Grid>
          <Grid size={{ xs: 12, sm: 6 }}>
            <TextField
              select
              label="Response Mode"
              fullWidth
              size="small"
              value={form.responseMode}
              onChange={(e) => setForm({ ...form, responseMode: e.target.value })}
            >
              {RESPONSE_MODES.map((mode) => (
                <MenuItem key={mode} value={mode}>
                  {mode}
                </MenuItem>
              ))}
            </TextField>
          </Grid>
          <Grid size={{ xs: 12, sm: 6 }}>
            <Stack direction="row" spacing={1} sx={{ height: "100%", alignItems: "center" }}>
              {LANGUAGE_OPTIONS.map((lang) => (
                <FormControlLabel
                  key={lang.code}
                  control={
                    <Checkbox
                      checked={form.languages.includes(lang.code)}
                      onChange={() => toggleLanguage(lang.code)}
                      size="small"
                    />
                  }
                  label={lang.label}
                />
              ))}
            </Stack>
          </Grid>
          <Grid size={{ xs: 12, sm: 6 }}>
            <FormControlLabel
              control={
                <Checkbox
                  checked={form.status}
                  onChange={(e) => setForm({ ...form, status: e.target.checked })}
                />
              }
              label="Active"
            />
          </Grid>
          <Grid size={{ xs: 12, sm: 6 }}>
            <FormControlLabel
              control={
                <Checkbox
                  checked={form.allowSingleSubmission}
                  onChange={(e) => setForm({ ...form, allowSingleSubmission: e.target.checked })}
                />
              }
              label="Single Submission Only"
            />
          </Grid>
        </Grid>
    </Drawer>
  );
}
