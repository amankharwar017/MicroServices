package com.masterservice.controller;

import com.masterservice.dto.FeedbackActivityResponseDto;
import com.masterservice.dto.FeedbackSubmissionDetailDto;
import com.masterservice.service.FeedbackActivityService;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/master/api/admin/feedback-activity")
@RequiredArgsConstructor
public class FeedbackActivityController {

    private final FeedbackActivityService feedbackActivityService;

    @GetMapping
    public ResponseEntity<Page<FeedbackActivityResponseDto>> getSubmissions(
            @RequestParam(required = false) Long questionnaireId,
            @RequestParam(required = false) String language,
            @RequestParam(required = false) String emailStatus,
            @RequestParam(required = false) String submissionStatus,
            @RequestParam(required = false) String search,
            Pageable pageable) {
        return feedbackActivityService.getSubmissions(questionnaireId, language, emailStatus, submissionStatus, search, pageable);
    }

    @GetMapping("/{submissionId}")
    public ResponseEntity<FeedbackSubmissionDetailDto> getSubmissionDetail(@PathVariable Long submissionId) {
        return feedbackActivityService.getSubmissionDetail(submissionId);
    }
}
