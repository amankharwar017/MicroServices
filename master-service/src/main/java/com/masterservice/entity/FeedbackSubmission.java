package com.masterservice.entity;

import com.fasterxml.jackson.annotation.JsonIgnore;
import jakarta.persistence.*;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.*;
import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;

@Entity
@Table(name = "feedback_submission")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class FeedbackSubmission {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @NotNull(message = "Questionnaire is required")
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "questionnaire_id", nullable = false)
    @JsonIgnore
    private Questionnaire questionnaire;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "invitation_id", nullable = true, unique = true)
    @JsonIgnore
    private FeedbackInvitation invitation;

    @Column(length = 150)
    private String respondentName;

    @Column(length = 20)
    private String mobileNumber;

    @NotBlank(message = "Recipient email is required")
    @Email(message = "Invalid recipient email format")
    @Column(nullable = false, length = 200)
    private String recipientEmail;

    @Column(length = 100)
    private String questionnaireCode;

    @Column(length = 30)
    @Builder.Default
    private String submissionStatus = "SUBMITTED";

    @NotBlank(message = "Selected language is required")
    @Column(nullable = false, length = 20)
    private String selectedLanguage;

    @CreationTimestamp
    @Column(updatable = false)
    private LocalDateTime submittedAt;

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(columnDefinition = "JSON")
    private Map<String, Object> questionSnapshot;

    @OneToMany(mappedBy = "submission", cascade = CascadeType.ALL, orphanRemoval = true)
    @Builder.Default
    private List<FeedbackAnswer> answers = new ArrayList<>();
}
