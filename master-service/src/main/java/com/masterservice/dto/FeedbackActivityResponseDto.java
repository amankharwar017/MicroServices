package com.masterservice.dto;

import lombok.Builder;
import lombok.Data;

import java.time.LocalDateTime;

@Data
@Builder
public class FeedbackActivityResponseDto {
    private Long submissionId;
    private Long invitationId;
    private Long questionnaireId;
    private String questionnaireName;
    private String recipientEmail;
    private LocalDateTime invitationCreatedAt;
    private LocalDateTime submittedAt;
    private String selectedLanguage;
    private String submissionStatus;
    private String emailStatus;
}
