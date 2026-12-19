package com.masterservice.dto;

import lombok.Builder;
import lombok.Getter;
import lombok.Setter;

import java.time.LocalDateTime;

@Getter
@Setter
@Builder
public class InvitationResponseDto {
    private Long id;
    private Long questionnaireId;
    private String questionnaireName;
    private String recipientEmail;
    private String uniqueToken;
    private String feedbackLink;
    private String emailSubject;
    private String emailMessage;
    private String emailStatus;
    private LocalDateTime sentAt;
    private LocalDateTime submittedAt;
    private LocalDateTime expiresAt;
    private LocalDateTime createdAt;
}
