
package com.masterservice.feedback.dto;

import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class QuestionResponseDto {

    private Long id;

    private Long questionnaireId;
    private Long sectionId;
    private Long parentQuestionId;

    private String questionText;
    private String questionType;
    private Integer questionLevel;

    private boolean mandatory;

    private String helperText;
    private String placeholder;
    private String defaultValue;

    private Integer displayOrder;
    private Integer minSelection;
    private Integer maxSelection;

    private String validationConfig;
    private boolean active;
}
