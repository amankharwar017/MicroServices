package com.masterservice.service;

import com.masterservice.dto.FeedbackActivityResponseDto;
import com.masterservice.dto.FeedbackSubmissionDetailDto;
import com.masterservice.dto.QuestionAnswerNodeDto;
import com.masterservice.entity.*;
import com.masterservice.exception.ResourceNotFoundException;
import com.masterservice.repository.FeedbackInvitationRepository;
import com.masterservice.repository.FeedbackSubmissionRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.http.ResponseEntity;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.*;

@Service
@RequiredArgsConstructor
public class FeedbackActivityService {

    private final FeedbackSubmissionRepository submissionRepository;
    private final FeedbackInvitationRepository invitationRepository;

    @Transactional(readOnly = true)
    public ResponseEntity<Page<FeedbackActivityResponseDto>> getSubmissions(
            Long questionnaireId, String language, String emailStatus, String submissionStatus,
            String search, Pageable pageable) {
        return ResponseEntity.ok(invitationRepository
                .searchActivityBoard(questionnaireId, language, emailStatus, submissionStatus, search, pageable)
                .map(row -> {
                    FeedbackInvitation inv = (FeedbackInvitation) row[0];
                    FeedbackSubmission sub = (FeedbackSubmission) row[1];
                    return FeedbackActivityResponseDto.builder()
                            .submissionId(sub != null ? sub.getId() : null)
                            .invitationId(inv.getId())
                            .questionnaireId(inv.getQuestionnaire().getId())
                            .questionnaireName(inv.getQuestionnaire().getQuestionnaireName())
                            .recipientEmail(inv.getRecipientEmail())
                            .invitationCreatedAt(inv.getCreatedAt())
                            .submittedAt(sub != null ? sub.getSubmittedAt() : null)
                            .selectedLanguage(sub != null ? sub.getSelectedLanguage() : null)
                            .submissionStatus(sub != null ? "SUBMITTED" : "PENDING")
                            .emailStatus(inv.getEmailStatus())
                            .build();
                }));
    }

    @Transactional(readOnly = true)
    public ResponseEntity<FeedbackSubmissionDetailDto> getSubmissionDetail(Long submissionId) {
        FeedbackSubmission submission = submissionRepository.findById(submissionId)
                .orElseThrow(() -> new ResourceNotFoundException("Submission not found with id: " + submissionId));

        Map<Long, FeedbackAnswer> answerMap = new HashMap<>();
        for (FeedbackAnswer ans : submission.getAnswers()) {
            answerMap.put(ans.getQuestionId(), ans);
        }

        List<QuestionAnswerNodeDto> hierarchy = new ArrayList<>();
        for (QuestionSection section : submission.getQuestionnaire().getSections()) {
            for (FeedbackQuestion q : section.getQuestions()) {
                if (q.getParentQuestion() == null) {
                    hierarchy.add(buildNode(q, answerMap));
                }
            }
        }

        return ResponseEntity.ok(FeedbackSubmissionDetailDto.builder()
                .submissionId(submission.getId())
                .questionnaireId(submission.getQuestionnaire().getId())
                .questionnaireName(submission.getQuestionnaire().getQuestionnaireName())
                .recipientEmail(submission.getRecipientEmail())
                .selectedLanguage(submission.getSelectedLanguage())
                .submittedAt(submission.getSubmittedAt())
                .emailStatus(submission.getInvitation().getEmailStatus())
                .questionSnapshot(submission.getQuestionSnapshot())
                .hierarchy(hierarchy)
                .build());
    }

    private QuestionAnswerNodeDto buildNode(FeedbackQuestion q, Map<Long, FeedbackAnswer> answerMap) {
        FeedbackAnswer ans = answerMap.get(q.getId());
        List<QuestionAnswerNodeDto> subNodes = q.getFeedbackSubQuestion() == null
                ? List.of()
                : q.getFeedbackSubQuestion().stream().map(sub -> buildNode(sub, answerMap)).toList();

        return QuestionAnswerNodeDto.builder()
                .questionId(q.getId())
                .question(q.getQuestion())
                .answerType(q.getAnswerType())
                .selectedOptionIds(ans != null ? ans.getSelectedOptionIds() : List.of())
                .answerValue(ans != null ? ans.getAnswerValue() : null)
                .subQuestions(subNodes)
                .build();
    }
}
