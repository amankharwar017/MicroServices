
package com.masterservice.feedback.dto;

import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class QuestionOptionResponseDto {

    private Long id;
    private Long questionId;

    private String optionValue;
    private String optionLabel;

    private Integer displayOrder;

    private boolean defaultOption;
    private boolean active;
}
