package com.masterservice.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class SectionRequestDto {
    @NotNull(message = "Questionnaire ID is required")
    private Long questionnaireId;

    @NotBlank(message = "Section name is required")
    private String sectionName;

    private String description;
    private Integer displayOrder = 0;
    private boolean status = true;
}
