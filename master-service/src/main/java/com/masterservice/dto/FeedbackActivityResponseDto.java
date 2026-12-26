package com.masterservice.dto;

import lombok.Builder;
import lombok.Getter;
import lombok.Setter;

import java.time.LocalDateTime;

@Getter
@Setter
@Builder
public class FeedbackActivityResponseDto {
    private Long submissionId;
    private Long invitationId;
    private Long questionnaireId;
    private String questionnaireName;
    private String respondentName;
    private String mobileNumber;
    private String recipientEmail;
    private LocalDateTime invitationCreatedAt;
    private LocalDateTime submittedAt;
    private String selectedLanguage;
    private String submissionStatus;
    private String emailStatus;
}
