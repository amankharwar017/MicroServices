package com.masterservice.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import lombok.Getter;
import lombok.Setter;

import java.time.LocalDateTime;
import java.util.List;

@Getter
@Setter
public class InvitationRequestDto {
    @NotNull(message = "Questionnaire ID is required")
    private Long questionnaireId;

    @NotEmpty(message = "At least one recipient email is required")
    private List<@Email(message = "Invalid email format") String> recipientEmails;

    @NotBlank(message = "Email subject is required")
    private String emailSubject;

    @NotBlank(message = "Email message is required")
    private String emailMessage;

    private String baseFeedbackUrl;
    private LocalDateTime expiresAt;
}
