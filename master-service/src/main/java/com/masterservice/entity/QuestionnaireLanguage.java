
package com.masterservice.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;

@Entity
@Table(name = "questionnaire_language")
@Getter
@Setter
public class QuestionnaireLanguage {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "questionnaire_id", nullable = false)
    private Questionnaire questionnaire;

    @Column(name = "language_code", nullable = false, length = 10)
    private String languageCode;

    @Column(name = "language_name", nullable = false, length = 50)
    private String languageName;

    @Column(name = "is_default", nullable = false)
    private boolean defaultLanguage = false;

    @Column(columnDefinition = "TEXT")
    private String instructions;

    @Column(name = "welcome_message", columnDefinition = "TEXT")
    private String welcomeMessage;

    @Column(name = "submit_success_message", columnDefinition = "TEXT")
    private String submitSuccessMessage;
}
