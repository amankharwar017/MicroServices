import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Alert,
  Box,
  Button,
  Chip,
  Divider,
  IconButton,
  Stack,
  TextField,
  Tooltip,
  Typography,
} from "@mui/material";
import Drawer from "../../components/Drawer";
import SendIcon from "@mui/icons-material/Send";
import ReplayIcon from "@mui/icons-material/Replay";
import ContentCopyIcon from "@mui/icons-material/ContentCopy";
import OpenInNewIcon from "@mui/icons-material/OpenInNew";
import type { MRT_ColumnDef } from "material-react-table";
import Swal from "sweetalert2";
import Table from "../../components/Table";
import {
  parseFeedbackError,
  resendInvitationApi,
  searchInvitationsApi,
  sendInvitationsApi,
} from "../feedback-api";
import type { Invitation, Questionnaire } from "../../types/feedback";

interface EmailDistributionDialogProps {
  open: boolean;
  onClose: () => void;
  questionnaire: Questionnaire | null;
}

export default function EmailDistributionDialog({
  open,
  onClose,
  questionnaire,
}: EmailDistributionDialogProps) {
  const [emailsInput, setEmailsInput] = useState("");
  const [emailSubject, setEmailSubject] = useState("");
  const [emailMessage, setEmailMessage] = useState("");
  const [sending, setSending] = useState(false);

  const [invitations, setInvitations] = useState<Invitation[]>([]);
  const [loadingList, setLoadingList] = useState(false);
  const [rowCount, setRowCount] = useState(0);
  const [pagination, setPagination] = useState({ pageIndex: 0, pageSize: 5 });

  const baseFeedbackUrl = `${window.location.origin}/?feedbackToken=`;

  const loadInvitations = useCallback(async () => {
    if (!questionnaire) return;
    setLoadingList(true);
    try {
      const { data } = await searchInvitationsApi({
        questionnaireId: questionnaire.id,
        page: pagination.pageIndex,
        size: pagination.pageSize,
      });
      setInvitations(data.content || []);
      setRowCount(data.totalElements || 0);
    } catch {
      // ignore
    } finally {
      setLoadingList(false);
    }
  }, [questionnaire, pagination.pageIndex, pagination.pageSize]);

  useEffect(() => {
    if (open && questionnaire) {
      setEmailSubject(`Feedback Request: ${questionnaire.questionnaireName}`);
      setEmailMessage(
        `Hello,\n\nWe would appreciate your feedback for "${questionnaire.questionnaireName}". Please click the link below to submit your response.\n\nThank you!`
      );
      setEmailsInput("");
      void loadInvitations();
    }
  }, [open, questionnaire, loadInvitations]);

  const handleSend = async () => {
    if (!questionnaire) return;
    const recipientEmails = emailsInput
      .split(/[\s,;]+/)
      .map((e) => e.trim())
      .filter(Boolean);

    if (recipientEmails.length === 0) {
      Swal.fire("Validation", "Please enter at least one recipient email.", "warning");
      return;
    }

    setSending(true);
    try {
      const responseData = await sendInvitationsApi({
        questionnaireId: questionnaire.id,
        recipientEmails,
        emailSubject,
        emailMessage,
        baseFeedbackUrl,
      });
      const results = Array.isArray(responseData)
        ? responseData
        : Array.isArray((responseData as { data?: Invitation[] })?.data)
        ? (responseData as { data: Invitation[] }).data
        : [];
      const sentCount = results.filter((r) => r.emailStatus === "SENT").length;
      const failedCount = results.filter((r) => r.emailStatus === "FAILED").length;
      if (failedCount === 0 && sentCount > 0) {
        onClose();
        Swal.fire("Success", `Invitations sent to ${sentCount} recipient(s).`, "success");
      } else if (sentCount === 0) {
        onClose();
        Swal.fire("Error", "Failed to send invitation emails. Please check SMTP configuration.", "error");
      } else {
        onClose();
        Swal.fire("Warning", `Sent to ${sentCount} recipient(s), failed for ${failedCount} recipient(s).`, "warning");
      }
      setEmailsInput("");
    } catch (err) {
      onClose();
      Swal.fire("Error", parseFeedbackError(err, "Failed to send invitations."), "error");
    } finally {
      setSending(false);
    }
  };

  const handleResend = async (invitation: Invitation) => {
    try {
      const updated = await resendInvitationApi(invitation.id, baseFeedbackUrl);
      if (updated.emailStatus === "SENT") {
        Swal.fire("Success", `Invitation resent to ${invitation.recipientEmail}`, "success");
      } else {
        Swal.fire("Error", `Failed to resend invitation to ${invitation.recipientEmail}.`, "error");
      }
      void loadInvitations();
    } catch (err) {
      Swal.fire("Error", parseFeedbackError(err, "Failed to resend invitation."), "error");
    }
  };

  const handleCopyLink = (token: string) => {
    const url = `${baseFeedbackUrl}${token}`;
    navigator.clipboard.writeText(url);
    Swal.fire({
      toast: true,
      position: "top-end",
      icon: "success",
      title: "Feedback link copied",
      showConfirmButton: false,
      timer: 1800,
    });
  };

  const columns = useMemo<MRT_ColumnDef<Invitation>[]>(
    () => [
      { accessorKey: "recipientEmail", header: "Recipient Email", size: 200 },
      {
        accessorKey: "emailStatus",
        header: "Email Status",
        size: 120,
        Cell: ({ cell }) => {
          const val = cell.getValue<string>();
          return (
            <Chip
              label={val}
              size="small"
              color={val === "SENT" ? "success" : val === "FAILED" ? "error" : "default"}
            />
          );
        },
      },
      {
        accessorKey: "submittedAt",
        header: "Submitted",
        size: 150,
        Cell: ({ cell }) => (cell.getValue<string>() ? "Yes" : "Pending"),
      },
      { accessorKey: "sentAt", header: "Sent At", size: 170 },
    ],
    []
  );

  return (
    <Drawer
      open={open}
      onClose={onClose}
      title={`Send Feedback via Email — ${questionnaire?.questionnaireName ?? ""}`}
      footer={
        <Stack direction="row" spacing={1} sx={{ justifyContent: "flex-end" }}>
          <Button variant="contained" color="error" onClick={onClose}>
            CLOSE
          </Button>
        </Stack>
      }
    >
      <Stack spacing={2}>
          <TextField
            label="Recipient Emails (comma, space, or newline separated) *"
            fullWidth
            size="small"
            multiline
            rows={2}
            placeholder="user1@example.com, user2@example.com"
            value={emailsInput}
            onChange={(e) => setEmailsInput(e.target.value)}
          />
          <TextField
            label="Email Subject *"
            fullWidth
            size="small"
            value={emailSubject}
            onChange={(e) => setEmailSubject(e.target.value)}
          />
          <TextField
            label="Email Message *"
            fullWidth
            size="small"
            multiline
            rows={3}
            value={emailMessage}
            onChange={(e) => setEmailMessage(e.target.value)}
          />
          <Alert severity="info" sx={{ py: 1 }}>
            <Typography variant="caption" sx={{ display: "block", fontWeight: 600 }}>
              {invitations.length > 0
                ? `Questionnaire Feedback Link (${invitations[0].recipientEmail}):`
                : `Questionnaire Feedback Link (${questionnaire?.questionnaireCode ?? ""}):`}
            </Typography>
            <Stack direction="row" spacing={1} sx={{ alignItems: "center", mt: 0.5 }}>
              <Typography variant="caption" sx={{ wordBreak: "break-all", flex: 1 }}>
                {invitations.length > 0
                  ? `${baseFeedbackUrl}${invitations[0].uniqueToken}`
                  : `${baseFeedbackUrl}${questionnaire?.questionnaireCode ?? ""}`}
              </Typography>
              {(invitations.length > 0 || questionnaire?.questionnaireCode) && (
                <>
                  <Tooltip title="Copy Link">
                    <IconButton
                      size="small"
                      color="primary"
                      onClick={() =>
                        handleCopyLink(
                          invitations.length > 0
                            ? invitations[0].uniqueToken
                            : questionnaire?.questionnaireCode || ""
                        )
                      }
                    >
                      <ContentCopyIcon fontSize="small" />
                    </IconButton>
                  </Tooltip>
                  <Tooltip title="Open Feedback Form">
                    <IconButton
                      size="small"
                      color="primary"
                      onClick={() =>
                        window.open(
                          `${baseFeedbackUrl}${questionnaire?.questionnaireCode || ""}`,
                          "_blank"
                        )
                      }
                    >
                      <OpenInNewIcon fontSize="small" />
                    </IconButton>
                  </Tooltip>
                </>
              )}
            </Stack>
          </Alert>
          <Box sx={{ display: "flex", justifyContent: "flex-end" }}>
            <Button
              variant="contained"
              startIcon={<SendIcon />}
              onClick={handleSend}
              disabled={sending}
            >
              {sending ? "Sending..." : "Send Email Invitations"}
            </Button>
          </Box>

          <Divider />

          <Typography variant="subtitle1" sx={{ fontWeight: 600 }}>
            Sent Invitations
          </Typography>
          <Table<Invitation>
            data={invitations}
            columns={columns}
            loading={loadingList}
            getRowId={(row) => String(row.id)}
            enableRowActions
            renderRowActions={(row) => (
              <Stack direction="row" spacing={0.5}>
                <Tooltip title="Resend Email">
                  <IconButton size="small" color="primary" onClick={() => handleResend(row)}>
                    <ReplayIcon fontSize="small" />
                  </IconButton>
                </Tooltip>
                <Tooltip title="Copy Feedback Link">
                  <IconButton
                    size="small"
                    color="info"
                    onClick={() => handleCopyLink(row.uniqueToken)}
                  >
                    <ContentCopyIcon fontSize="small" />
                  </IconButton>
                </Tooltip>
                <Tooltip title="Open Feedback Form">
                  <IconButton
                    size="small"
                    color="primary"
                    onClick={() => window.open(`${baseFeedbackUrl}${questionnaire?.questionnaireCode || row.uniqueToken}`, "_blank")}
                  >
                    <OpenInNewIcon fontSize="small" />
                  </IconButton>
                </Tooltip>
              </Stack>
            )}
            serverSide={{
              rowCount,
              pagination,
              onPaginationChange: setPagination,
            }}
            maxHeight="32vh"
          />
        </Stack>
    </Drawer>
  );
}
