package com.masterservice.controller;

import com.masterservice.dto.FeedbackSubmissionRequestDto;
import com.masterservice.dto.PublicQuestionnaireResponseDto;
import com.masterservice.service.PublicFeedbackService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/public/feedback")
@RequiredArgsConstructor
public class PublicFeedbackController {

    private final PublicFeedbackService publicFeedbackService;

    @GetMapping("/{token}")
    public ResponseEntity<PublicQuestionnaireResponseDto> getQuestionnaire(@PathVariable String token) {
        return publicFeedbackService.getQuestionnaireByToken(token);
    }

    @PostMapping("/{token}/submit")
    public ResponseEntity<Map<String, String>> submitFeedback(@PathVariable String token,
                                                              @Valid @RequestBody FeedbackSubmissionRequestDto request) {
        return publicFeedbackService.submitFeedback(token, request);
    }
}
