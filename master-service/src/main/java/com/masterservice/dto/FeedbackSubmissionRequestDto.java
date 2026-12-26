package com.masterservice.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.Size;
import lombok.Getter;
import lombok.Setter;

import java.util.List;

@Getter
@Setter
public class FeedbackSubmissionRequestDto {
    @NotBlank(message = "Respondent name is required")
    @Size(max = 150, message = "Respondent name must not exceed 150 characters")
    private String respondentName;

    @NotBlank(message = "Mobile number is required")
    @Size(max = 20, message = "Mobile number must not exceed 20 characters")
    private String mobileNumber;

    @NotBlank(message = "Email address is required")
    @Email(message = "Invalid email format")
    @Size(max = 200, message = "Email must not exceed 200 characters")
    private String email;

    @NotBlank(message = "Selected language is required")
    private String selectedLanguage;

    @NotEmpty(message = "Answers cannot be empty")
    @Valid
    private List<AnswerItemDto> answers;
}
