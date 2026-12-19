package com.masterservice.dto;

import lombok.Builder;
import lombok.Data;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;

@Data
@Builder
public class FeedbackSubmissionDetailDto {
    private Long submissionId;
    private Long questionnaireId;
    private String questionnaireName;
    private String recipientEmail;
    private String selectedLanguage;
    private LocalDateTime submittedAt;
    private String emailStatus;
    private Map<String, Object> questionSnapshot;
    private List<QuestionAnswerNodeDto> hierarchy;
}
