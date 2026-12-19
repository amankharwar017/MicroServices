package com.masterservice.service;

import com.masterservice.dto.*;
import com.masterservice.entity.*;
import com.masterservice.exception.InvalidInvitationException;
import com.masterservice.repository.FeedbackInvitationRepository;
import com.masterservice.repository.FeedbackSubmissionRepository;
import com.masterservice.util.FeedbackUtil;
import com.masterservice.validator.FeedbackValidator;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.*;

@Service
@RequiredArgsConstructor
public class PublicFeedbackService {

    private final FeedbackInvitationRepository invitationRepository;
    private final FeedbackSubmissionRepository submissionRepository;
    private final SectionService sectionService;
    private final FeedbackValidator feedbackValidator;

    @Transactional(readOnly = true)
    public ResponseEntity<PublicQuestionnaireResponseDto> getQuestionnaireByToken(String token) {
        FeedbackInvitation invitation = invitationRepository.findByUniqueToken(token)
                .orElseThrow(() -> new InvalidInvitationException("Invalid or unknown feedback invitation token."));

        feedbackValidator.validateInvitationForAccess(invitation);
        if (submissionRepository.existsByInvitationId(invitation.getId())) {
            throw new com.masterservice.exception.FeedbackAlreadySubmittedException(
                    "Feedback has already been submitted for this invitation.");
        }
        Questionnaire q = invitation.getQuestionnaire();

        List<SectionResponseDto> sections = sectionService.getSectionsByQuestionnaire(q.getId()).stream()
                .filter(s -> FeedbackUtil.statusActive().equalsIgnoreCase(s.getStatus()))
                .toList();

        return ResponseEntity.ok(PublicQuestionnaireResponseDto.builder()
                .questionnaireId(q.getId())
                .questionnaireName(q.getQuestionnaireName())
                .questionnaireCode(q.getQuestionnaireCode())
                .description(q.getDescription())
                .languages(q.getLanguages())
                .responseMode(q.getResponseMode())
                .allowSingleSubmission(q.getAllowSingleSubmission())
                .recipientEmail(invitation.getRecipientEmail())
                .sections(sections)
                .build());
    }

    @Transactional
    public ResponseEntity<Map<String, String>> submitFeedback(String token, FeedbackSubmissionRequestDto request) {
        FeedbackInvitation invitation = invitationRepository.findByUniqueToken(token)
                .orElseThrow(() -> new InvalidInvitationException("Invalid or unknown feedback invitation token."));

        feedbackValidator.validateInvitationForAccess(invitation);
        if (submissionRepository.existsByInvitationId(invitation.getId())) {
            throw new com.masterservice.exception.FeedbackAlreadySubmittedException(
                    "Feedback has already been submitted for this invitation.");
        }
        Questionnaire q = invitation.getQuestionnaire();

        Map<Long, List<Long>> selectedOptionsByQuestion = new HashMap<>();
        Map<Long, String> textAnswersByQuestion = new HashMap<>();
        for (AnswerItemDto item : request.getAnswers()) {
            selectedOptionsByQuestion.put(
                    item.getQuestionId(),
                    item.getSelectedOptionIds() != null ? item.getSelectedOptionIds() : List.of()
            );
            textAnswersByQuestion.put(item.getQuestionId(), item.getAnswerValue());
        }

        feedbackValidator.validateSubmissionAnswers(q, request.getSelectedLanguage(),
                selectedOptionsByQuestion, textAnswersByQuestion);

        Map<String, Object> snapshot = buildSnapshot(q);

        FeedbackSubmission submission = FeedbackSubmission.builder()
                .questionnaire(q)
                .invitation(invitation)
                .recipientEmail(invitation.getRecipientEmail())
                .selectedLanguage(request.getSelectedLanguage())
                .questionSnapshot(snapshot)
                .build();

        List<FeedbackAnswer> answerEntities = new ArrayList<>();
        for (AnswerItemDto item : request.getAnswers()) {
            answerEntities.add(FeedbackAnswer.builder()
                    .submission(submission)
                    .questionId(item.getQuestionId())
                    .selectedOptionIds(item.getSelectedOptionIds() != null ? item.getSelectedOptionIds() : List.of())
                    .answerValue(item.getAnswerValue())
                    .build());
        }
        submission.setAnswers(answerEntities);
        submissionRepository.save(submission);

        invitation.setEmailStatus(FeedbackUtil.emailSubmitted());
        invitation.setSubmittedAt(LocalDateTime.now());
        invitationRepository.save(invitation);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(Map.of("message", "Feedback submitted successfully."));
    }

    private Map<String, Object> buildSnapshot(Questionnaire q) {
        Map<String, Object> snapshot = new LinkedHashMap<>();
        snapshot.put("questionnaireId", q.getId());
        snapshot.put("questionnaireName", q.getQuestionnaireName());
        snapshot.put("sections", sectionService.getSectionsByQuestionnaire(q.getId()));
        return snapshot;
    }
}
