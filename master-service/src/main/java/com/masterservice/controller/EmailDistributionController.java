package com.masterservice.controller;

import com.masterservice.dto.InvitationRequestDto;
import com.masterservice.dto.InvitationResponseDto;
import com.masterservice.service.EmailDistributionService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/admin/invitations")
@RequiredArgsConstructor
public class EmailDistributionController {

    private final EmailDistributionService emailDistributionService;

    @PostMapping("/send")
    public ResponseEntity<List<InvitationResponseDto>> sendInvitations(@Valid @RequestBody InvitationRequestDto dto) {
        return emailDistributionService.createAndSendInvitations(dto);
    }

    @PostMapping("/{id}/resend")
    public ResponseEntity<InvitationResponseDto> resend(@PathVariable Long id,
                                                        @RequestParam(required = false) String baseFeedbackUrl) {
        return emailDistributionService.resendInvitation(id, baseFeedbackUrl);
    }

    @GetMapping
    public ResponseEntity<Page<InvitationResponseDto>> search(
            @RequestParam(required = false) Long questionnaireId,
            @RequestParam(required = false) String emailStatus,
            @RequestParam(required = false) String search,
            Pageable pageable) {
        return emailDistributionService.searchInvitations(questionnaireId, emailStatus, search, pageable);
    }
}
