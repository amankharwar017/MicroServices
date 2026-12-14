package com.masterservice.feedback.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;
import java.time.LocalDateTime;

@Entity
@Table(name = "feedback_submission")
@Getter
@Setter
public class FeedbackSubmission {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @OneToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "invitation_id", nullable = false, unique = true)
    private FeedbackInvitation invitation;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "questionnaire_id", nullable = false)
    private Questionnaire questionnaire;

    @Column(name = "respondent_name", length = 150)
    private String respondentName;

    @Column(name = "respondent_email", length = 150)
    private String respondentEmail;

    @Column(name = "language_code", length = 10)
    private String languageCode;

    @Column(name = "started_at")
    private LocalDateTime startedAt;

    @Column(name = "submitted_at")
    private LocalDateTime submittedAt;

    @Column(name = "ip_address", length = 50)
    private String ipAddress;

    @Column(name = "completion_status", nullable = false, length = 20)
    private String completionStatus = "IN_PROGRESS";
}