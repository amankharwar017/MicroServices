package com.masterservice.service;

import com.masterservice.dto.InvitationRequestDto;
import com.masterservice.dto.InvitationResponseDto;
import com.masterservice.entity.FeedbackInvitation;
import com.masterservice.entity.Questionnaire;
import com.masterservice.exception.ResourceNotFoundException;
import com.masterservice.repository.FeedbackInvitationRepository;
import com.masterservice.util.FeedbackUtil;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

@Slf4j
@Service
@RequiredArgsConstructor
public class EmailDistributionService {

    private final FeedbackInvitationRepository invitationRepository;
    private final QuestionnaireService questionnaireService;
    private final JavaMailSender mailSender;

    @Value("${spring.mail.username}")
    private String senderEmail;

    @Transactional
    public ResponseEntity<List<InvitationResponseDto>> createAndSendInvitations(InvitationRequestDto dto) {
        Questionnaire questionnaire = questionnaireService.findById(dto.getQuestionnaireId());
        String baseUrl = (dto.getBaseFeedbackUrl() != null && !dto.getBaseFeedbackUrl().isBlank())
                ? dto.getBaseFeedbackUrl().trim()
                : "http://localhost:5173/?feedbackToken=";
        String feedbackLink = buildPermanentFeedbackLink(baseUrl, questionnaire.getQuestionnaireCode());

        List<InvitationResponseDto> results = new ArrayList<>();
        for (String email : dto.getRecipientEmails()) {
            String token = FeedbackUtil.generateSecureToken();
            FeedbackInvitation invitation = FeedbackInvitation.builder()
                    .questionnaire(questionnaire)
                    .recipientEmail(email)
                    .uniqueToken(token)
                    .emailSubject(dto.getEmailSubject())
                    .emailMessage(dto.getEmailMessage())
                    .emailStatus(FeedbackUtil.emailPending())
                    .expiresAt(dto.getExpiresAt())
                    .build();

            invitation = invitationRepository.save(invitation);
            sendEmail(invitation, feedbackLink);
            invitation = invitationRepository.save(invitation);
            results.add(toDto(invitation, feedbackLink));
        }
        return ResponseEntity.status(HttpStatus.CREATED).body(results);
    }

    @Transactional
    public ResponseEntity<InvitationResponseDto> resendInvitation(Long invitationId, String baseFeedbackUrl) {
        FeedbackInvitation invitation = invitationRepository.findById(invitationId)
                .orElseThrow(() -> new ResourceNotFoundException("Invitation not found with id: " + invitationId));
        String baseUrl = (baseFeedbackUrl != null && !baseFeedbackUrl.isBlank())
                ? baseFeedbackUrl.trim() : "http://localhost:5173/?feedbackToken=";
        String feedbackLink = buildPermanentFeedbackLink(baseUrl, invitation.getQuestionnaire().getQuestionnaireCode());
        sendEmail(invitation, feedbackLink);
        return ResponseEntity.ok(toDto(invitationRepository.save(invitation), feedbackLink));
    }

    private String buildPermanentFeedbackLink(String baseUrl, String questionnaireCode) {
        if (baseUrl.endsWith("=")) {
            return baseUrl + questionnaireCode;
        }
        String normalized = baseUrl.replaceAll("/$", "");
        return normalized + "/?feedbackToken=" + questionnaireCode;
    }

    @Transactional(readOnly = true)
    public ResponseEntity<Page<InvitationResponseDto>> searchInvitations(Long questionnaireId, String emailStatus, String search, Pageable pageable) {
        return ResponseEntity.ok(invitationRepository.searchInvitations(questionnaireId, emailStatus, search, pageable)
                .map(inv -> toDto(inv, null)));
    }

    private void sendEmail(FeedbackInvitation invitation, String feedbackLink) {
        try {
            SimpleMailMessage message = new SimpleMailMessage();
            message.setFrom(senderEmail);
            message.setTo(invitation.getRecipientEmail());
            message.setSubject(invitation.getEmailSubject());
            message.setText(invitation.getEmailMessage() + "\n\nFeedback Link: " + feedbackLink);
            mailSender.send(message);
            invitation.setEmailStatus(FeedbackUtil.emailSent());
            invitation.setSentAt(LocalDateTime.now());
        } catch (Exception ex) {
            log.error("Failed to send feedback invitation email to {}: {}", invitation.getRecipientEmail(), ex.getMessage(), ex);
            invitation.setEmailStatus(FeedbackUtil.emailFailed());
        }
    }

    private InvitationResponseDto toDto(FeedbackInvitation inv, String feedbackLink) {
        return InvitationResponseDto.builder()
                .id(inv.getId())
                .questionnaireId(inv.getQuestionnaire().getId())
                .questionnaireName(inv.getQuestionnaire().getQuestionnaireName())
                .recipientEmail(inv.getRecipientEmail())
                .uniqueToken(inv.getUniqueToken())
                .feedbackLink(feedbackLink)
                .emailSubject(inv.getEmailSubject())
                .emailMessage(inv.getEmailMessage())
                .emailStatus(inv.getEmailStatus())
                .sentAt(inv.getSentAt())
                .submittedAt(inv.getSubmittedAt())
                .expiresAt(inv.getExpiresAt())
                .createdAt(inv.getCreatedAt())
                .build();
    }
}
