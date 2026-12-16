package com.masterservice.controller;

import com.masterservice.dto.PublicQuestionnaireResponseDto;
import com.masterservice.dto.QuestionnaireLanguageResponseDto;
import com.masterservice.service.UserFeedbackService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;
import java.util.Set;

@RestController
@RequestMapping("/feedback/public")
@RequiredArgsConstructor
public class UserFeedbackController {

    private final UserFeedbackService userFeedbackService;

    @GetMapping("/{token}")
    public ResponseEntity<PublicQuestionnaireResponseDto> getPublicQuestionnaire(
            @PathVariable String token,
            @RequestParam(required = false) String languageCode) {

        return ResponseEntity.ok(
                userFeedbackService.getPublicQuestionnaire(token, languageCode)
        );
    }

    @PostMapping("/{token}/visible-questions")
    public ResponseEntity<Set<Long>> getVisibleQuestionIds(@PathVariable String token, @RequestBody Map<Long, String> answers) {
        return ResponseEntity.ok(userFeedbackService.getVisibleQuestionIds(token, answers));
    }

    @PostMapping("/{token}/submit")
    public ResponseEntity<String> submitFeedback(
            @PathVariable String token,
            @RequestParam(required = false) String languageCode,
            @RequestBody Map<Long, String> answers) {

        String message = userFeedbackService.submitFeedback(
                token, languageCode, answers);

        return ResponseEntity.ok(message);
    }

    @GetMapping("/{token}/languages")
    public ResponseEntity<List<QuestionnaireLanguageResponseDto>> getPublicQuestionnaireLanguages(@PathVariable String token) {
        return ResponseEntity.ok(userFeedbackService.getPublicQuestionnaireLanguages(token));
    }
}
