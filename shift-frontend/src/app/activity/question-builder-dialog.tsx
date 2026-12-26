import { useCallback, useEffect, useState } from "react";
import {
  Accordion,
  AccordionDetails,
  AccordionSummary,
  Box,
  Button,
  Checkbox,
  Chip,
  Divider,
  FormControlLabel,
  Grid,
  IconButton,
  MenuItem,
  Stack,
  TextField,
  Typography,
} from "@mui/material";
import Drawer from "../../components/Drawer";
import ExpandMoreIcon from "@mui/icons-material/ExpandMore";
import AddIcon from "@mui/icons-material/Add";
import DeleteIcon from "@mui/icons-material/Delete";
import EditIcon from "@mui/icons-material/Edit";
import ArrowUpwardIcon from "@mui/icons-material/ArrowUpward";
import ArrowDownwardIcon from "@mui/icons-material/ArrowDownward";
import Swal from "sweetalert2";
import {
  createQuestionApi,
  createSectionApi,
  deleteQuestionApi,
  deleteSectionApi,
  getQuestionsBySection,
  getSectionsByQuestionnaire,
  parseFeedbackError,
  updateQuestionApi,
} from "../feedback-api";
import type { Question, QuestionOption, Questionnaire, Section } from "../../types/feedback";

interface QuestionBuilderDialogProps {
  open: boolean;
  onClose: () => void;
  questionnaire: Questionnaire | null;
}

const QUESTION_TYPES = [
  "TEXT_FIELD",
  "TEXT_AREA",
  "SINGLE_SELECT",
  "MULTIPLE_SELECT",
  "STAR_RATING",
  "EMOJI_RATING",
  "DROPDOWN",
  "YES_NO",
  "DATE",
  "TIME",
  "NUMBER",
];

const OPTION_BASED_TYPES = ["DROPDOWN", "SINGLE_SELECT", "EMOJI_RATING", "MULTIPLE_SELECT", "YES_NO"];

export default function QuestionBuilderDialog({
  open,
  onClose,
  questionnaire,
}: QuestionBuilderDialogProps) {
  const [sections, setSections] = useState<Section[]>([]);
  const [questionsBySection, setQuestionsBySection] = useState<Record<number, Question[]>>({});
  const [loading, setLoading] = useState(false);

  // New section form
  const [sectionName, setSectionName] = useState("");
  const [sectionDescription, setSectionDescription] = useState("");

  // New question form per section
  const [activeSectionId, setActiveSectionId] = useState<number | null>(null);
  const [parentQuestionId, setParentQuestionId] = useState<number | null>(null);
  const [ticketFor, setTicketFor] = useState<string[]>([]);
  const [qText, setQText] = useState("");
  const [qTextHi, setQTextHi] = useState("");
  const [qDescription, setQDescription] = useState("");
  const [qPlaceholder, setQPlaceholder] = useState("");
  const [answerType, setAnswerType] = useState("TEXT_FIELD");
  const [qOptionsText, setQOptionsText] = useState("");
  const [minSelection, setMinSelection] = useState<string>("");
  const [maxSelection, setMaxSelection] = useState<string>("");
  const [mandatory, setMandatory] = useState(true);
  const [editingQuestionId, setEditingQuestionId] = useState<number | null>(null);

  const loadAll = useCallback(async () => {
    if (!questionnaire) return;
    setLoading(true);
    try {
      const { data: secs } = await getSectionsByQuestionnaire(questionnaire.id);
      setSections(secs || []);
      const qMap: Record<number, Question[]> = {};
      await Promise.all(
        (secs || []).map(async (sec) => {
          const { data: qs } = await getQuestionsBySection(sec.id);
          qMap[sec.id] = qs || [];
        })
      );
      setQuestionsBySection(qMap);
    } catch (err) {
      Swal.fire("Error", parseFeedbackError(err, "Failed to load sections."), "error");
    } finally {
      setLoading(false);
    }
  }, [questionnaire]);

  useEffect(() => {
    if (open && questionnaire) {
      void loadAll();
    }
  }, [open, questionnaire, loadAll]);

  const handleAddSection = async () => {
    if (!questionnaire || !sectionName.trim()) {
      Swal.fire("Validation", "Section name is required.", "warning");
      return;
    }
    try {
      await createSectionApi({
        questionnaireId: questionnaire.id,
        sectionName: sectionName.trim(),
        description: sectionDescription.trim() || undefined,
        displayOrder: sections.length + 1,
        status: true,
      });
      setSectionName("");
      setSectionDescription("");
      void loadAll();
    } catch (err) {
      Swal.fire("Error", parseFeedbackError(err, "Failed to create section."), "error");
    }
  };

  const handleDeleteSection = async (sectionId: number) => {
    try {
      await deleteSectionApi(sectionId);
      void loadAll();
    } catch (err) {
      Swal.fire("Error", parseFeedbackError(err, "Failed to delete section."), "error");
    }
  };

  const handleAddQuestion = async (sectionId: number) => {
    if (!qText.trim()) {
      Swal.fire("Validation", "Question text is required.", "warning");
      return;
    }
    const needsOptions = OPTION_BASED_TYPES.includes(answerType);
    const parsedOptions: QuestionOption[] = qOptionsText
      .split(",")
      .map((o) => o.trim())
      .filter(Boolean)
      .map((label, idx) => ({ optionId: idx + 1, id: idx + 1, label, value: label }));

    if (needsOptions && parsedOptions.length === 0) {
      Swal.fire("Validation", "Please provide comma-separated options.", "warning");
      return;
    }

    try {
      const existing = questionsBySection[sectionId] || [];
      const payload = {
        sectionId,
        parentQuestionId: parentQuestionId ?? undefined,
        ticketFor:
          parentQuestionId && ticketFor.length > 0
            ? ticketFor
            : needsOptions
            ? parsedOptions.map((o) => String(o.label ?? o.value ?? "")).filter(Boolean)
            : undefined,
        question: qText.trim(),
        description: qDescription.trim() || undefined,
        placeholder: qPlaceholder.trim() || undefined,
        answerType,
        option: needsOptions ? parsedOptions : [],
        minSelection: minSelection ? Number(minSelection) : undefined,
        maxSelection: maxSelection ? Number(maxSelection) : undefined,
        mandatory,
        displayOrder: editingQuestionId
          ? (existing.find((item) => item.id === editingQuestionId)?.displayOrder ?? existing.length + 1)
          : existing.length + 1,
        translations: qTextHi.trim() ? { hi: qTextHi.trim() } : {},
        status: true,
      };
      if (editingQuestionId) {
        await updateQuestionApi(editingQuestionId, payload);
      } else {
        await createQuestionApi(payload);
      }
      setEditingQuestionId(null);
      setQText("");
      setQTextHi("");
      setQDescription("");
      setQPlaceholder("");
      setQOptionsText("");
      setParentQuestionId(null);
      setTicketFor([]);
      setMinSelection("");
      setMaxSelection("");
      setActiveSectionId(null);
      void loadAll();
    } catch (err) {
      Swal.fire("Error", parseFeedbackError(err, "Failed to create question."), "error");
    }
  };

  const handleDeleteQuestion = async (questionId: number) => {
    try {
      await deleteQuestionApi(questionId);
      void loadAll();
    } catch (err) {
      Swal.fire("Error", parseFeedbackError(err, "Failed to delete question."), "error");
    }
  };

  const startEditQuestion = (secId: number, q: Question) => {
    setActiveSectionId(secId);
    setEditingQuestionId(q.id);
    setParentQuestionId(q.parentQuestionId ?? null);
    setQText(q.question || "");
    setQTextHi(typeof q.translations?.hi === "string" ? q.translations.hi : "");
    setQDescription(q.description || "");
    setQPlaceholder(q.placeholder || "");
    setAnswerType(q.answerType || "TEXT_FIELD");
    setQOptionsText((q.option || []).map((o) => String(o.label ?? o.value ?? "")).filter(Boolean).join(", "));
    setMandatory(Boolean(q.mandatory));
    setTicketFor([]);
  };

  const handleMoveQuestion = async (secId: number, q: Question, direction: -1 | 1) => {
    const siblings = (questionsBySection[secId] || []).filter(
      (item) => (item.parentQuestionId ?? null) === (q.parentQuestionId ?? null)
    );
    const idx = siblings.findIndex((item) => item.id === q.id);
    const targetIdx = idx + direction;
    if (idx < 0 || targetIdx < 0 || targetIdx >= siblings.length) return;
    const swap = siblings[targetIdx];
    try {
      await Promise.all([
        updateQuestionApi(q.id, {
          sectionId: secId,
          parentQuestionId: q.parentQuestionId ?? undefined,
          answerType: q.answerType,
          mandatory: q.mandatory,
          option: q.option || [],
          question: q.question,
          description: q.description,
          placeholder: q.placeholder,
          displayOrder: swap.displayOrder,
          translations: q.translations || {},
          status: q.status,
        }),
        updateQuestionApi(swap.id, {
          sectionId: secId,
          parentQuestionId: swap.parentQuestionId ?? undefined,
          answerType: swap.answerType,
          mandatory: swap.mandatory,
          option: swap.option || [],
          question: swap.question,
          description: swap.description,
          placeholder: swap.placeholder,
          displayOrder: q.displayOrder,
          translations: swap.translations || {},
          status: swap.status,
        }),
      ]);
      void loadAll();
    } catch (err) {
      Swal.fire("Error", parseFeedbackError(err, "Failed to reorder question."), "error");
    }
  };

  return (
    <Drawer
      open={open}
      onClose={onClose}
      title={`Question Builder — ${questionnaire?.questionnaireName ?? ""}`}
      footer={
        <Stack direction="row" spacing={1} sx={{ justifyContent: "flex-end" }}>
          <Button onClick={onClose}>Close</Button>
        </Stack>
      }
    >
      <Stack spacing={2}>
          <Box sx={{ p: 2, bgcolor: "action.hover", borderRadius: 1 }}>
            <Typography variant="subtitle2" gutterBottom>
              Add New Section
            </Typography>
            <Grid container spacing={1.5} sx={{ alignItems: "center" }}>
              <Grid size={{ xs: 12, sm: 5 }}>
                <TextField
                  label="Section Name *"
                  fullWidth
                  size="small"
                  value={sectionName}
                  onChange={(e) => setSectionName(e.target.value)}
                />
              </Grid>
              <Grid size={{ xs: 12, sm: 5 }}>
                <TextField
                  label="Description"
                  fullWidth
                  size="small"
                  value={sectionDescription}
                  onChange={(e) => setSectionDescription(e.target.value)}
                />
              </Grid>
              <Grid size={{ xs: 12, sm: 2 }}>
                <Button
                  variant="contained"
                  fullWidth
                  startIcon={<AddIcon />}
                  onClick={handleAddSection}
                >
                  Add
                </Button>
              </Grid>
            </Grid>
          </Box>

          <Divider />

          {loading ? (
            <Typography variant="body2" color="text.secondary">
              Loading sections...
            </Typography>
          ) : sections.length === 0 ? (
            <Typography variant="body2" color="text.secondary">
              No sections yet. Add a section above to start adding questions.
            </Typography>
          ) : (
            sections.map((sec) => {
              const qs = questionsBySection[sec.id] || [];
              return (
                <Accordion key={sec.id} defaultExpanded>
                  <AccordionSummary expandIcon={<ExpandMoreIcon />}>
                    <Stack
                      direction="row"
                      sx={{ width: "100%", pr: 1, justifyContent: "space-between", alignItems: "center" }}
                    >
                      <Typography sx={{ fontWeight: 600 }}>
                        {sec.sectionName} ({qs.length} questions)
                      </Typography>
                      <IconButton
                        size="small"
                        color="error"
                        onClick={(e) => {
                          e.stopPropagation();
                          void handleDeleteSection(sec.id);
                        }}
                      >
                        <DeleteIcon fontSize="small" />
                      </IconButton>
                    </Stack>
                  </AccordionSummary>
                  <AccordionDetails>
                    <Stack spacing={1.5}>
                      {(() => {
                        const renderQuestionTree = (list: Question[], depth: number) =>
                          list.map((q, idx) => {
                            const mapChildren = Object.values(q.feedbackSubQuestion || {}).flat();
                            const children =
                              mapChildren.length > 0
                                ? mapChildren
                                : qs.filter((item) => item.parentQuestionId === q.id);
                            return (
                              <Accordion
                                key={q.id}
                                defaultExpanded
                                sx={{
                                  ml: depth * 2,
                                  mb: 1,
                                  border: "1px solid",
                                  borderColor: depth === 0 ? "divider" : depth === 1 ? "primary.light" : "secondary.light",
                                  borderLeftWidth: depth > 0 ? 3 : 1,
                                  "&:before": { display: "none" },
                                }}
                              >
                                <AccordionSummary expandIcon={<ExpandMoreIcon />}>
                                  <Stack
                                    direction="row"
                                    sx={{ width: "100%", pr: 1, justifyContent: "space-between", alignItems: "center" }}
                                  >
                                    <Box>
                                      <Typography variant="body2" sx={{ fontWeight: 600 }}>
                                        {idx + 1}. {q.question}
                                        {q.mandatory && " *"}
                                      </Typography>
                                      <Stack direction="row" spacing={1} sx={{ mt: 0.5, flexWrap: "wrap" }}>
                                        <Chip label={q.answerType} size="small" variant="outlined" />
                                        {depth === 1 && (
                                          <Chip label="Sub-Question" size="small" color="info" variant="outlined" />
                                        )}
                                        {depth >= 2 && (
                                          <Chip label="Sub-Sub-Question" size="small" color="secondary" variant="outlined" />
                                        )}
                                        {q.option?.length ? (
                                          <Typography variant="caption" color="text.secondary">
                                            Options: {q.option.map((o) => String(o.label ?? o.value ?? "")).join(", ")}
                                          </Typography>
                                        ) : null}
                                      </Stack>
                                    </Box>
                                    <Stack
                                      direction="row"
                                      spacing={0.5}
                                      sx={{ alignItems: "center" }}
                                      onClick={(e) => e.stopPropagation()}
                                    >
                                      <IconButton
                                        size="small"
                                        onClick={() => handleMoveQuestion(sec.id, q, -1)}
                                        disabled={idx === 0}
                                        title="Move Up"
                                      >
                                        <ArrowUpwardIcon fontSize="small" />
                                      </IconButton>
                                      <IconButton
                                        size="small"
                                        onClick={() => handleMoveQuestion(sec.id, q, 1)}
                                        disabled={idx === list.length - 1}
                                        title="Move Down"
                                      >
                                        <ArrowDownwardIcon fontSize="small" />
                                      </IconButton>
                                      <IconButton
                                        size="small"
                                        color="info"
                                        onClick={() => startEditQuestion(sec.id, q)}
                                        title="Edit Question"
                                      >
                                        <EditIcon fontSize="small" />
                                      </IconButton>
                                      {depth < 2 && (
                                        <Button
                                          size="small"
                                          variant="outlined"
                                          onClick={() => {
                                            setEditingQuestionId(null);
                                            setActiveSectionId(sec.id);
                                            setParentQuestionId(q.id);
                                            setTicketFor([]);
                                          }}
                                        >
                                          {depth === 0 ? "+ Sub-Question" : "+ Sub-Sub-Question"}
                                        </Button>
                                      )}
                                      <IconButton
                                        size="small"
                                        color="error"
                                        onClick={() => handleDeleteQuestion(q.id)}
                                      >
                                        <DeleteIcon fontSize="small" />
                                      </IconButton>
                                    </Stack>
                                  </Stack>
                                </AccordionSummary>
                                <AccordionDetails sx={{ pt: 0 }}>
                                  {renderQuestionTree(children, depth + 1)}
                                </AccordionDetails>
                              </Accordion>
                            );
                          });
                        const topLevel = qs.filter((item) => !item.parentQuestionId);
                        return renderQuestionTree(topLevel, 0);
                      })()}

                      {activeSectionId === sec.id ? (
                        <Box sx={{ p: 1.5, bgcolor: "action.hover", borderRadius: 1 }}>
                          {parentQuestionId && (() => {
                            const parentQ = qs.find((item) => item.id === parentQuestionId);
                            if (!parentQ) return null;
                            return (
                              <Box sx={{ mb: 1.5, p: 1, bgcolor: "background.paper", borderRadius: 1, border: "1px solid", borderColor: "info.light" }}>
                                <Typography variant="caption" color="info.main" sx={{ fontWeight: 600, display: "block" }}>
                                  Adding Sub-Question under: "{parentQ.question}"
                                </Typography>
                                {parentQ.option && parentQ.option.length > 0 && (
                                  <Box sx={{ mt: 1 }}>
                                    <Typography variant="caption" color="text.secondary" sx={{ display: "block", mb: 0.5 }}>
                                      Show When Parent Answer Is (Condition):
                                    </Typography>
                                    <Stack direction="row" spacing={1} sx={{ flexWrap: "wrap" }}>
                                      {parentQ.option.map((opt, oIdx) => {
                                        const optLabel = String(opt.label ?? opt.value ?? `Option ${oIdx + 1}`);
                                        const checked = ticketFor.includes(optLabel);
                                        return (
                                          <FormControlLabel
                                            key={optLabel}
                                            control={
                                              <Checkbox
                                                size="small"
                                                checked={checked}
                                                onChange={() => {
                                                  setTicketFor((prev) =>
                                                    prev.includes(optLabel)
                                                      ? prev.filter((val) => val !== optLabel)
                                                      : [...prev, optLabel]
                                                  );
                                                }}
                                              />
                                            }
                                            label={optLabel}
                                          />
                                        );
                                      })}
                                    </Stack>
                                  </Box>
                                )}
                              </Box>
                            );
                          })()}
                          <Grid container spacing={1.5}>
                            <Grid size={{ xs: 12, sm: 6 }}>
                              <TextField
                                label="Question (English) *"
                                fullWidth
                                size="small"
                                value={qText}
                                onChange={(e) => setQText(e.target.value)}
                              />
                            </Grid>
                            <Grid size={{ xs: 12, sm: 6 }}>
                              <TextField
                                label="Question (Hindi)"
                                fullWidth
                                size="small"
                                value={qTextHi}
                                onChange={(e) => setQTextHi(e.target.value)}
                              />
                            </Grid>
                            <Grid size={{ xs: 12, sm: 4 }}>
                              <TextField
                                select
                                label="Answer Type"
                                fullWidth
                                size="small"
                                value={answerType}
                                onChange={(e) => setAnswerType(e.target.value)}
                              >
                                {QUESTION_TYPES.map((t) => (
                                  <MenuItem key={t} value={t}>
                                    {t}
                                  </MenuItem>
                                ))}
                              </TextField>
                            </Grid>
                            {OPTION_BASED_TYPES.includes(answerType) && (
                              <Grid size={{ xs: 12, sm: 5 }}>
                                <TextField
                                  label="Options (comma-separated) *"
                                  fullWidth
                                  size="small"
                                  value={qOptionsText}
                                  onChange={(e) => setQOptionsText(e.target.value)}
                                />
                              </Grid>
                            )}
                            <Grid size={{ xs: 12, sm: 3 }}>
                              <FormControlLabel
                                control={
                                  <Checkbox
                                    checked={mandatory}
                                    onChange={(e) => setMandatory(e.target.checked)}
                                    size="small"
                                  />
                                }
                                label="Mandatory"
                              />
                            </Grid>
                            <Grid size={{ xs: 12 }}>
                              <Stack direction="row" spacing={1} sx={{ justifyContent: "flex-end" }}>
                                <Button size="small" onClick={() => setActiveSectionId(null)}>
                                  Cancel
                                </Button>
                                <Button
                                  size="small"
                                  variant="contained"
                                  onClick={() => handleAddQuestion(sec.id)}
                                >
                                  Save Question
                                </Button>
                              </Stack>
                            </Grid>
                          </Grid>
                        </Box>
                      ) : (
                        <Box>
                          <Button
                            size="small"
                            startIcon={<AddIcon />}
                            onClick={() => setActiveSectionId(sec.id)}
                          >
                            Add Question
                          </Button>
                        </Box>
                      )}
                    </Stack>
                  </AccordionDetails>
                </Accordion>
              );
            })
          )}
        </Stack>
    </Drawer>
  );
}
