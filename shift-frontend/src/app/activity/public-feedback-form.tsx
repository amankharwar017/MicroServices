import { useEffect, useState } from "react";
import {
  Alert,
  Box,
  Button,
  Checkbox,
  CircularProgress,
  Container,
  Divider,
  FormControlLabel,
  FormGroup,
  MenuItem,
  Paper,
  Radio,
  RadioGroup,
  Rating,
  Stack,
  TextField,
  Typography,
} from "@mui/material";
import CheckCircleIcon from "@mui/icons-material/CheckCircle";
import SendIcon from "@mui/icons-material/Send";
import {
  getPublicQuestionnaireApi,
  parseFeedbackError,
  submitPublicFeedbackApi,
} from "../feedback-api";
import type { PublicQuestionnaireResponse, Question } from "../../types/feedback";

interface PublicFeedbackFormProps {
  token: string;
}

export default function PublicFeedbackForm({ token }: PublicFeedbackFormProps) {
  const [data, setData] = useState<PublicQuestionnaireResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [selectedLanguage, setSelectedLanguage] = useState("en");
  const [languageChosen, setLanguageChosen] = useState(false);
  const [respondentName, setRespondentName] = useState("");
  const [mobileNumber, setMobileNumber] = useState("");
  const [email, setEmail] = useState("");
  const [answers, setAnswers] = useState<Record<number, string>>({});
  const [fieldErrors, setFieldErrors] = useState<{ respondentName?: string; mobileNumber?: string; email?: string }>({});
  const [questionErrors, setQuestionErrors] = useState<Record<number, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  useEffect(() => {
    setLoading(true);
    getPublicQuestionnaireApi(token)
      .then((res) => {
        setData(res.data);
        if (res.data.languages?.length) {
          setSelectedLanguage(res.data.languages[0]);
          if (res.data.languages.length <= 1) {
            setLanguageChosen(true);
          }
        } else {
          setLanguageChosen(true);
        }
      })
      .catch((err) => {
        setError(parseFeedbackError(err, "Invalid or expired feedback link."));
      })
      .finally(() => setLoading(false));
  }, [token]);

  const setAnswer = (questionId: number, value: string) => {
    setAnswers((prev) => ({ ...prev, [questionId]: value }));
    setQuestionErrors((prev) => {
      if (!prev[questionId]) return prev;
      const next = { ...prev };
      delete next[questionId];
      return next;
    });
  };

  const toggleCheckbox = (questionId: number, option: string) => {
    const current = (answers[questionId] || "")
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    const exists = current.includes(option);
    const next = exists ? current.filter((o) => o !== option) : [...current, option];
    setAnswer(questionId, next.join(", "));
  };

  const getQuestionLabel = (q: Question): string => {
    if (selectedLanguage !== "en" && q.translations?.[selectedLanguage]) {
      return String(q.translations[selectedLanguage]);
    }
    return q.question;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!data || submitting || submitted) return;

    const nextFieldErrors: { respondentName?: string; mobileNumber?: string; email?: string } = {};
    if (!respondentName.trim()) {
      nextFieldErrors.respondentName = "Respondent Name is required.";
    }
    if (!mobileNumber.trim()) {
      nextFieldErrors.mobileNumber = "Mobile Number is required.";
    }
    if (!email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      nextFieldErrors.email = "A valid Email Address is required.";
    }

    const nextQuestionErrors: Record<number, string> = {};
    for (const q of Object.values(data.questions || {})) {
      if (q.mandatory && !answers[q.id]?.trim()) {
        nextQuestionErrors[q.id] = "This question is required.";
      }
    }

    setFieldErrors(nextFieldErrors);
    setQuestionErrors(nextQuestionErrors);

    if (Object.keys(nextFieldErrors).length > 0 || Object.keys(nextQuestionErrors).length > 0) {
      setError("Please fill all mandatory fields highlighted in red.");
      return;
    }

    setSubmitting(true);
    setError("");
    try {
      await submitPublicFeedbackApi(token, {
        respondentName: respondentName.trim(),
        mobileNumber: mobileNumber.trim(),
        email: email.trim(),
        selectedLanguage,
        answers: Object.entries(answers).map(([qId, val]) => ({
          questionId: Number(qId),
          answerValue: val,
        })),
      });
      setSubmitted(true);
    } catch (err) {
      setError(parseFeedbackError(err, "Failed to submit feedback."));
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <Box sx={{ display: "flex", justifyContent: "center", alignItems: "center", minHeight: "100vh" }}>
        <CircularProgress />
      </Box>
    );
  }

  if (submitted) {
    return (
      <Container maxWidth="sm" sx={{ py: 8 }}>
        <Paper sx={{ p: 4, textAlign: "center" }}>
          <CheckCircleIcon color="success" sx={{ fontSize: 56, mb: 1 }} />
          <Typography variant="h5" sx={{ fontWeight: 700 }} gutterBottom>
            Thank You!
          </Typography>
          <Typography variant="body1" color="text.secondary">
            Your feedback has been submitted successfully.
          </Typography>
        </Paper>
      </Container>
    );
  }

  if (!data) {
    return (
      <Container maxWidth="sm" sx={{ py: 8 }}>
        <Alert severity="error">{error || "Feedback form not found."}</Alert>
      </Container>
    );
  }

  const renderQuestionInput = (q: Question) => {
    const opts = (q.option || []).map((o) => String(o.label ?? o.value ?? "")).filter(Boolean);
    const val = answers[q.id] || "";

    switch (q.answerType) {
      case "TEXT_AREA":
      case "TEXTAREA":
        return (
          <TextField
            fullWidth
            multiline
            rows={3}
            size="small"
            value={val}
            onChange={(e) => setAnswer(q.id, e.target.value)}
          />
        );
      case "SINGLE_SELECT":
      case "YES_NO":
      case "RADIO":
        return (
          <RadioGroup value={val} onChange={(e) => setAnswer(q.id, e.target.value)}>
            {opts.map((opt) => (
              <FormControlLabel key={opt} value={opt} control={<Radio size="small" />} label={opt} />
            ))}
          </RadioGroup>
        );
      case "MULTIPLE_SELECT":
      case "CHECKBOX": {
        const selected = val.split(",").map((s) => s.trim()).filter(Boolean);
        return (
          <FormGroup>
            {opts.map((opt) => (
              <FormControlLabel
                key={opt}
                control={
                  <Checkbox
                    size="small"
                    checked={selected.includes(opt)}
                    onChange={() => toggleCheckbox(q.id, opt)}
                  />
                }
                label={opt}
              />
            ))}
          </FormGroup>
        );
      }
      case "DROPDOWN":
        return (
          <TextField
            select
            fullWidth
            size="small"
            value={val}
            onChange={(e) => setAnswer(q.id, e.target.value)}
          >
            {opts.map((opt) => (
              <MenuItem key={opt} value={opt}>
                {opt}
              </MenuItem>
            ))}
          </TextField>
        );
      case "STAR_RATING":
      case "RATING":
        return (
          <Rating
            value={Number(val) || 0}
            onChange={(_, newValue) => setAnswer(q.id, String(newValue || ""))}
          />
        );
      case "EMOJI_RATING": {
        const emojis = opts.length > 0 ? opts : ["😊", "😐", "😞"];
        return (
          <RadioGroup row value={val} onChange={(e) => setAnswer(q.id, e.target.value)}>
            {emojis.map((opt) => (
              <FormControlLabel key={opt} value={opt} control={<Radio size="small" />} label={opt} />
            ))}
          </RadioGroup>
        );
      }
      case "DATE":
        return (
          <TextField
            type="date"
            fullWidth
            size="small"
            value={val}
            onChange={(e) => setAnswer(q.id, e.target.value)}
          />
        );
      case "TIME":
        return (
          <TextField
            type="time"
            fullWidth
            size="small"
            value={val}
            onChange={(e) => setAnswer(q.id, e.target.value)}
          />
        );
      case "EMOJI_RATING": {
        const emojiOpts = options.length > 0 ? options : ["😡", "😞", "😐", "🙂", "😍"];
        return (
          <Box sx={{ display: "flex", flexWrap: "wrap", gap: 1.5, mt: 0.5 }}>
            {emojiOpts.map((opt) => {
              const selected = val === opt;
              return (
                <Paper
                  key={opt}
                  variant="outlined"
                  onClick={() => setAnswer(q.id, opt)}
                  sx={{
                    px: 2,
                    py: 1,
                    cursor: "pointer",
                    borderRadius: 2,
                    fontSize: "1.5rem",
                    borderWidth: selected ? 2 : 1,
                    borderColor: selected ? "primary.main" : "divider",
                    bgcolor: selected ? "primary.50" : "background.paper",
                    transition: "all 0.15s ease",
                    "&:hover": { borderColor: "primary.main", transform: "scale(1.06)" },
                  }}
                >
                  {opt}
                </Paper>
              );
            })}
          </Box>
        );
      }
      case "NUMBER":
        return (
          <TextField
            type="number"
            fullWidth
            size="small"
            value={val}
            onChange={(e) => setAnswer(q.id, e.target.value)}
          />
        );
      default:
        return (
          <TextField
            fullWidth
            size="small"
            value={val}
            onChange={(e) => setAnswer(q.id, e.target.value)}
          />
        );
    }
  };

  if (!languageChosen && (data.languages?.length || 0) > 1) {
    const langMeta: Record<string, { symbol: string; label: string; sub: string }> = {
      en: { symbol: "A", label: "English", sub: "EN" },
      hi: { symbol: "ह", label: "Hindi", sub: "हिन्दी" },
    };
    return (
      <Container maxWidth="xs" sx={{ py: { xs: 6, sm: 10 }, px: 2 }}>
        <Paper elevation={2} sx={{ p: { xs: 3, sm: 4 }, textAlign: "center", borderRadius: 3 }}>
          <Typography variant="h6" sx={{ fontWeight: 700 }} gutterBottom>
            {data.questionnaireName}
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
            Select Language
          </Typography>
          <Box
            sx={{
              display: "grid",
              gridTemplateColumns: "repeat(2, 1fr)",
              gap: 2,
            }}
          >
            {data.languages.map((lang) => {
              const meta = langMeta[lang.toLowerCase()] || {
                symbol: lang.slice(0, 1).toUpperCase(),
                label: lang.toUpperCase(),
                sub: "",
              };
              const isSelected = selectedLanguage === lang;
              return (
                <Paper
                  key={lang}
                  variant="outlined"
                  onClick={() => {
                    setSelectedLanguage(lang);
                    setLanguageChosen(true);
                  }}
                  sx={{
                    p: 2.5,
                    borderRadius: 2.5,
                    cursor: "pointer",
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "center",
                    justifyContent: "center",
                    gap: 0.75,
                    borderWidth: isSelected ? 2 : 1,
                    borderColor: isSelected ? "primary.main" : "divider",
                    transition: "all 0.15s ease",
                    "&:hover": {
                      borderColor: "primary.main",
                      bgcolor: "action.hover",
                      transform: "translateY(-2px)",
                    },
                  }}
                >
                  <Typography variant="h4" sx={{ fontWeight: 700, lineHeight: 1.2 }}>
                    {meta.symbol}
                  </Typography>
                  <Typography variant="body1" sx={{ fontWeight: 600 }}>
                    {meta.label}
                  </Typography>
                  {meta.sub && (
                    <Typography variant="caption" color="text.secondary">
                      {meta.sub}
                    </Typography>
                  )}
                </Paper>
              );
            })}
          </Box>
        </Paper>
      </Container>
    );
  }

  const groupedSections = Object.values(data.questions || {}).reduce<
    Array<{ sectionId: number; sectionName: string; questions: Question[] }>
  >((acc, q) => {
    const existing = acc.find((s) => s.sectionId === q.sectionId);
    if (existing) {
      existing.questions.push(q);
    } else {
      acc.push({
        sectionId: q.sectionId,
        sectionName: q.sectionName || `Section ${q.sectionId}`,
        questions: [q],
      });
    }
    return acc;
  }, []);

  return (
    <Container maxWidth="md" sx={{ py: { xs: 2, sm: 4 }, px: { xs: 1.5, sm: 3 } }}>
      <Paper sx={{ p: { xs: 2, sm: 4 } }}>
        <Stack spacing={2} component="form" noValidate onSubmit={handleSubmit}>
          <Stack direction={{ xs: "column", sm: "row" }} spacing={2} sx={{ justifyContent: "space-between", alignItems: { xs: "stretch", sm: "flex-start" } }}>
            <Box>
              <Typography variant="h5" sx={{ fontWeight: 700, fontSize: { xs: "1.25rem", sm: "1.5rem" } }}>
                {data.questionnaireName}
              </Typography>
            </Box>
          </Stack>

          {error && <Alert severity="error">{error}</Alert>}

          <Paper variant="outlined" sx={{ p: 2 }}>
            <Typography variant="subtitle1" sx={{ fontWeight: 600, mb: 1.5 }}>
              Respondent Details
            </Typography>
            <Stack spacing={2}>
              <TextField
                label="Respondent Name"
                value={respondentName}
                onChange={(e) => {
                  setRespondentName(e.target.value);
                  if (fieldErrors.respondentName) setFieldErrors((p) => ({ ...p, respondentName: undefined }));
                }}
                error={Boolean(fieldErrors.respondentName)}
                helperText={fieldErrors.respondentName}
                slotProps={{ inputLabel: { sx: { "& .MuiFormLabel-asterisk": { color: "error.main" } } } }}
                required
                fullWidth
                size="small"
              />
              <TextField
                label="Mobile Number"
                value={mobileNumber}
                onChange={(e) => {
                  setMobileNumber(e.target.value);
                  if (fieldErrors.mobileNumber) setFieldErrors((p) => ({ ...p, mobileNumber: undefined }));
                }}
                error={Boolean(fieldErrors.mobileNumber)}
                helperText={fieldErrors.mobileNumber}
                slotProps={{ inputLabel: { sx: { "& .MuiFormLabel-asterisk": { color: "error.main" } } } }}
                required
                fullWidth
                size="small"
              />
              <TextField
                label="Email Address"
                type="email"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  if (fieldErrors.email) setFieldErrors((p) => ({ ...p, email: undefined }));
                }}
                error={Boolean(fieldErrors.email)}
                helperText={fieldErrors.email}
                slotProps={{ inputLabel: { sx: { "& .MuiFormLabel-asterisk": { color: "error.main" } } } }}
                required
                fullWidth
                size="small"
              />
            </Stack>
          </Paper>

          <Divider />

          {groupedSections.map((sec) => (
            <Box key={sec.sectionId} sx={{ mb: 2 }}>
              <Typography variant="h6" sx={{ fontWeight: 600 }} gutterBottom>
                {sec.sectionName}
              </Typography>
              <Stack spacing={2}>
                {(sec.questions || []).map((q, idx) => {
                  const renderQuestionNode = (node: Question, labelPrefix: string, depth: number) => {
                    const selectedVal = (answers[node.id] || "").trim();
                    const parentTicketFor = (node as Question & { ticketFor?: string[] }).ticketFor;
                    const inTicketFor =
                      !parentTicketFor || parentTicketFor.length === 0 || (selectedVal !== "" && parentTicketFor.includes(selectedVal));
                    const subQuestions = node.feedbackSubQuestion
                      ? [
                          ...(inTicketFor && selectedVal ? node.feedbackSubQuestion[selectedVal] || [] : []),
                          ...(node.feedbackSubQuestion["default"] || []),
                        ]
                      : [];
                    return (
                      <Box
                        key={node.id}
                        sx={{
                          ml: depth * 3,
                          mt: depth > 0 ? 1.5 : 0,
                          pl: depth > 0 ? 2 : 0,
                          borderLeft: depth > 0 ? "2px solid" : "none",
                          borderColor: "primary.light",
                        }}
                      >
                        <Typography
                          variant="body2"
                          color={questionErrors[node.id] ? "error" : "text.primary"}
                          sx={{ fontWeight: 500 }}
                          gutterBottom
                        >
                          {labelPrefix}. {getQuestionLabel(node)}
                          {node.mandatory && (
                            <Box component="span" sx={{ color: "error.main", ml: 0.5 }}>
                              *
                            </Box>
                          )}
                        </Typography>
                        {renderQuestionInput(node)}
                        {questionErrors[node.id] && (
                          <Typography variant="caption" color="error" sx={{ mt: 0.5, display: "block" }}>
                            {questionErrors[node.id]}
                          </Typography>
                        )}
                        {subQuestions.map((subQ, sIdx) =>
                          renderQuestionNode(subQ, `${labelPrefix}.${sIdx + 1}`, depth + 1)
                        )}
                      </Box>
                    );
                  };

                  return renderQuestionNode(q, String(idx + 1), 0);
                })}
              </Stack>
            </Box>
          ))}

          <Box sx={{ display: "flex", justifyContent: "flex-end" }}>
            <Button
              type="submit"
              variant="contained"
              size="large"
              startIcon={<SendIcon />}
              disabled={submitting}
            >
              {submitting ? "Submitting..." : "Submit Feedback"}
            </Button>
          </Box>
        </Stack>
      </Paper>
    </Container>
  );
}
