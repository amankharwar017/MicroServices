package com.masterservice.entity;

import com.fasterxml.jackson.annotation.JsonIgnore;
import jakarta.persistence.*;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.*;
import org.hibernate.annotations.CreationTimestamp;

import java.time.LocalDateTime;

@Entity
@Table(name = "feedback_invitation")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class FeedbackInvitation {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @NotNull(message = "Questionnaire is required")
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "questionnaire_id", nullable = false)
    @JsonIgnore
    private Questionnaire questionnaire;

    @NotBlank(message = "Recipient email is required")
    @Email(message = "Invalid recipient email format")
    @Column(nullable = false, length = 200)
    private String recipientEmail;

    @NotBlank(message = "Unique token is required")
    @Column(nullable = false, unique = true, length = 128)
    private String uniqueToken;

    @NotBlank(message = "Email subject is required")
    @Column(nullable = false, length = 255)
    private String emailSubject;

    @NotBlank(message = "Email message is required")
    @Column(nullable = false, columnDefinition = "TEXT")
    private String emailMessage;

    @NotBlank(message = "Email status is required")
    @Column(nullable = false, length = 20)
    @Builder.Default
    private String emailStatus = "PENDING";

    private LocalDateTime sentAt;

    private LocalDateTime submittedAt;

    private LocalDateTime expiresAt;

    @CreationTimestamp
    @Column(updatable = false)
    private LocalDateTime createdAt;
}
