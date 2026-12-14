package com.masterservice.feedback.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;

@Entity
@Table(
        name = "option_translation",
        uniqueConstraints = {
                @UniqueConstraint(
                        columnNames = {"option_id", "language_code"}
                )
        }
)
@Getter
@Setter
public class OptionTranslation {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "option_id", nullable = false)
    private QuestionOption questionOption;

    @Column(name = "language_code", nullable = false, length = 10)
    private String languageCode;

    @Column(name = "option_label", nullable = false, length = 255)
    private String optionLabel;
}