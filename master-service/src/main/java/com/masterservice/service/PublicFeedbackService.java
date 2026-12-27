package com.masterservice.service;

import com.masterservice.dto.*;
import com.masterservice.entity.*;
import com.masterservice.exception.InvalidInvitationException;
import com.masterservice.repository.FeedbackInvitationRepository;
import com.masterservice.repository.FeedbackSubmissionRepository;
import com.masterservice.repository.QuestionnaireRepository;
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
    private final QuestionnaireRepository questionnaireRepository;
    private final SectionService sectionService;
    private final FeedbackValidator feedbackValidator;

    @Transactional(readOnly = true)
    public ResponseEntity<PublicQuestionnaireResponseDto> getQuestionnaireByToken(String token) {
        Optional<Questionnaire> qOpt = questionnaireRepository.findByQuestionnaireCode(token);
        Questionnaire q;
        String recipientEmail = "";
        if (qOpt.isPresent()) {
            q = qOpt.get();
        } else {
            FeedbackInvitation invitation = invitationRepository.findByUniqueToken(token)
                    .orElseThrow(() -> new InvalidInvitationException("Invalid or unknown feedback link."));
            feedbackValidator.validateInvitationForAccess(invitation);
            q = invitation.getQuestionnaire();
            recipientEmail = invitation.getRecipientEmail();
        }
        List<SectionResponseDto> sections = sectionService.getSectionsByQuestionnaire(q.getId()).stream().filter(SectionResponseDto::isStatus).toList();
        Map<String, QuestionResponseDto> questionsMap = new LinkedHashMap<>();
        for (SectionResponseDto sec : sections) {
            if (sec.getQuestions() != null) {
                for (QuestionResponseDto question : sec.getQuestions()) {
                    if (question.isStatus()) {
                        questionsMap.put(String.valueOf(question.getId()), question);
                    }
                }
            }
        }
        return ResponseEntity.ok(PublicQuestionnaireResponseDto.builder()
                .questionnaireName(q.getQuestionnaireName())
                .languages(q.getLanguages())
                .totalQuestions(questionsMap.size())
                .questions(questionsMap)
                .build());
    }

    @Transactional
    public ResponseEntity<Map<String, String>> submitFeedback(String token, FeedbackSubmissionRequestDto request) {
        Optional<Questionnaire> qOpt = questionnaireRepository.findByQuestionnaireCode(token);
        FeedbackInvitation invitation = null;
        Questionnaire q;
        if (qOpt.isPresent()) {
            q = qOpt.get();
        } else {
            invitation = invitationRepository.findByUniqueToken(token)
                    .orElseThrow(() -> new InvalidInvitationException("Invalid or unknown feedback link."));
            feedbackValidator.validateInvitationForAccess(invitation);
            if (submissionRepository.existsByInvitationId(invitation.getId())) {
                invitation = null;
            }
            q = qOpt.orElseGet(invitation::getQuestionnaire);
        }
        Map<Long, List<Long>> selectedOptionsByQuestion = new HashMap<>();
        Map<Long, String> textAnswersByQuestion = new HashMap<>();
        for (AnswerItemDto item : request.getAnswers()) {
            selectedOptionsByQuestion.put(item.getQuestionId(), item.getSelectedOptionIds() != null ? item.getSelectedOptionIds() : List.of());
            textAnswersByQuestion.put(item.getQuestionId(), item.getAnswerValue());
        }
        feedbackValidator.validateSubmissionAnswers(q, request.getSelectedLanguage(), selectedOptionsByQuestion, textAnswersByQuestion);
        Map<String, Object> snapshot = buildSnapshot(q);
        FeedbackSubmission submission = FeedbackSubmission.builder()
                .questionnaire(q)
                .invitation(invitation)
                .respondentName(request.getRespondentName().trim())
                .mobileNumber(request.getMobileNumber().trim())
                .recipientEmail(request.getEmail().trim())
                .questionnaireCode(q.getQuestionnaireCode())
                .selectedLanguage(request.getSelectedLanguage())
                .submissionStatus("SUBMITTED")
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
        if (invitation != null) {
            invitation.setEmailStatus(FeedbackUtil.emailSubmitted());
            invitation.setSubmittedAt(LocalDateTime.now());
            invitationRepository.save(invitation);
        }
        return ResponseEntity.status(HttpStatus.CREATED).body(Map.of("message", "Feedback submitted successfully."));
    }

    private Map<String, Object> buildSnapshot(Questionnaire q) {
        Map<String, Object> snapshot = new LinkedHashMap<>();
        snapshot.put("questionnaireId", q.getId());
        snapshot.put("questionnaireName", q.getQuestionnaireName());
        snapshot.put("sections", sectionService.getSectionsByQuestionnaire(q.getId()));
        return snapshot;
    }
}
