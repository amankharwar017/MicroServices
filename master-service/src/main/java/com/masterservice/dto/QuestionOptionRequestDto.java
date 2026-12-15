
package com.masterservice.dto;

import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class QuestionOptionRequestDto {

    private Long questionId;

    private String optionValue;
    private String optionLabel;

    private Integer displayOrder;

    private boolean defaultOption = false;
    private boolean active = true;
}
