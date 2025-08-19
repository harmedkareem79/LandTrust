;; land-title-nft.clar
;; LandTrust Land Title NFT Contract
;; Clarity v2
;; Implements minting of property titles as NFTs with metadata, updates, uniqueness checks, ownership history, and admin controls
;; Complies with SIP-009 NFT trait for Stacks

(use-trait nft-trait .sip009-nft-trait.sip009-nft-trait) ;; Assuming a standard SIP-009 trait is deployed separately

(define-constant ERR-NOT-AUTHORIZED u100)
(define-constant ERR-INVALID-TOKEN-ID u101)
(define-constant ERR-INSUFFICIENT-PERMISSIONS u102)
(define-constant ERR-DUPLICATE-PROPERTY u103)
(define-constant ERR-PAUSED u104)
(define-constant ERR-ZERO-ADDRESS u105)
(define-constant ERR-INVALID-METADATA u106)
(define-constant ERR-TOKEN-NOT-FOUND u107)
(define-constant ERR-UPDATE-NOT-ALLOWED u108)
(define-constant ERR-HISTORY-OVERFLOW u109)

;; NFT metadata constants
(define-constant CONTRACT-OWNER tx-sender)
(define-constant MAX-HISTORY-LENGTH u10) ;; Limit history to prevent unbounded growth

;; Admin and contract state
(define-data-var admin principal tx-sender)
(define-data-var paused bool false)
(define-data-var last-token-id uint u0)

;; Maps for NFT data
(define-map token-owners uint principal) ;; token-id -> owner
(define-map token-metadata uint {location: (string-ascii 256), boundaries: (string-ascii 1024), description: (string-ascii 512)}) ;; token-id -> metadata
(define-map property-hashes (buff 32) uint) ;; hash(location + boundaries) -> token-id for uniqueness
(define-map ownership-history uint (list 10 principal)) ;; token-id -> list of past owners (limited)

;; Private helper: is-admin
(define-private (is-admin)
  (is-eq tx-sender (var-get admin))
)

;; Private helper: ensure not paused
(define-private (ensure-not-paused)
  (asserts! (not (var-get paused)) (err ERR-PAUSED))
)

;; Private helper: compute property hash
(define-private (compute-property-hash (location (string-ascii 256)) (boundaries (string-ascii 1024)))
  (hash160 (concat (as-max-len? (concat location boundaries) u1280) (err ERR-INVALID-METADATA)))
)

;; Private helper: validate metadata
(define-private (validate-metadata (metadata {location: (string-ascii 256), boundaries: (string-ascii 1024), description: (string-ascii 512)}))
  (and (> (len (get location metadata)) u0) (> (len (get boundaries metadata)) u0))
)

;; Transfer admin rights
(define-public (transfer-admin (new-admin principal))
  (begin
    (asserts! (is-admin) (err ERR-NOT-AUTHORIZED))
    (asserts! (not (is-eq new-admin 'SP000000000000000000002Q6VF78)) (err ERR-ZERO-ADDRESS))
    (var-set admin new-admin)
    (ok true)
  )
)

;; Pause/unpause the contract
(define-public (set-paused (pause bool))
  (begin
    (asserts! (is-admin) (err ERR-NOT-AUTHORIZED))
    (var-set paused pause)
    (ok pause)
  )
)

;; Mint a new land title NFT
(define-public (mint (recipient principal) (metadata {location: (string-ascii 256), boundaries: (string-ascii 1024), description: (string-ascii 512)}))
  (begin
    (asserts! (or (is-admin) (is-eq tx-sender CONTRACT-OWNER)) (err ERR-NOT-AUTHORIZED))
    (ensure-not-paused)
    (asserts! (not (is-eq recipient 'SP000000000000000000002Q6VF78)) (err ERR-ZERO-ADDRESS))
    (asserts! (validate-metadata metadata) (err ERR-INVALID-METADATA))
    (let ((property-hash (compute-property-hash (get location metadata) (get boundaries metadata))))
      (asserts! (is-none (map-get? property-hashes property-hash)) (err ERR-DUPLICATE-PROPERTY))
      (let ((new-token-id (+ (var-get last-token-id) u1)))
        (map-set token-owners new-token-id recipient)
        (map-set token-metadata new-token-id metadata)
        (map-set property-hashes property-hash new-token-id)
        (map-set ownership-history new-token-id (list recipient))
        (var-set last-token-id new-token-id)
        (print {event: "mint", token-id: new-token-id, recipient: recipient, metadata: metadata})
        (ok new-token-id)
      )
    )
  )
)

;; Update NFT metadata (only by owner or admin, for improvements/subdivisions)
(define-public (update-metadata (token-id uint) (new-metadata {location: (string-ascii 256), boundaries: (string-ascii 1024), description: (string-ascii 512)}))
  (begin
    (ensure-not-paused)
    (let ((owner (unwrap! (map-get? token-owners token-id) (err ERR-TOKEN-NOT-FOUND))))
      (asserts! (or (is-eq tx-sender owner) (is-admin)) (err ERR-INSUFFICIENT-PERMISSIONS))
      (asserts! (validate-metadata new-metadata) (err ERR-INVALID-METADATA))
      ;; Check if hash changes; if so, ensure no duplicate
      (let ((old-metadata (unwrap! (map-get? token-metadata token-id) (err ERR-TOKEN-NOT-FOUND)))
            (old-hash (compute-property-hash (get location old-metadata) (get boundaries old-metadata)))
            (new-hash (compute-property-hash (get location new-metadata) (get boundaries new-metadata))))
        (if (not (is-eq old-hash new-hash))
          (begin
            (asserts! (is-none (map-get? property-hashes new-hash)) (err ERR-DUPLICATE-PROPERTY))
            (map-delete property-hashes old-hash)
            (map-set property-hashes new-hash token-id)
          )
          true
        )
        (map-set token-metadata token-id new-metadata)
        (print {event: "update-metadata", token-id: token-id, new-metadata: new-metadata})
        (ok true)
      )
    )
  )
)

;; Transfer NFT (SIP-009 compliant)
(define-public (transfer (token-id uint) (sender principal) (recipient principal))
  (begin
    (ensure-not-paused)
    (asserts! (is-eq tx-sender sender) (err ERR-NOT-AUTHORIZED))
    (asserts! (not (is-eq recipient 'SP000000000000000000002Q6VF78)) (err ERR-ZERO-ADDRESS))
    (let ((owner (unwrap! (map-get? token-owners token-id) (err ERR-TOKEN-NOT-FOUND))))
      (asserts! (is-eq owner sender) (err ERR-INSUFFICIENT-PERMISSIONS))
      (map-set token-owners token-id recipient)
      (let ((history (default-to (list) (map-get? ownership-history token-id))))
        (asserts! (< (len history) MAX-HISTORY-LENGTH) (err ERR-HISTORY-OVERFLOW))
        (map-set ownership-history token-id (append history recipient))
      )
      (print {event: "transfer", token-id: token-id, from: sender, to: recipient})
      (ok true)
    )
  )
)

;; Burn NFT (only by owner or admin)
(define-public (burn (token-id uint))
  (begin
    (ensure-not-paused)
    (let ((owner (unwrap! (map-get? token-owners token-id) (err ERR-TOKEN-NOT-FOUND))))
      (asserts! (or (is-eq tx-sender owner) (is-admin)) (err ERR-INSUFFICIENT-PERMISSIONS))
      (let ((metadata (unwrap! (map-get? token-metadata token-id) (err ERR-TOKEN-NOT-FOUND)))
            (property-hash (compute-property-hash (get location metadata) (get boundaries metadata))))
        (map-delete token-owners token-id)
        (map-delete token-metadata token-id)
        (map-delete property-hashes property-hash)
        (map-delete ownership-history token-id)
        (print {event: "burn", token-id: token-id})
        (ok true)
      )
    )
  )
)

;; Read-only: get last token ID (SIP-009)
(define-read-only (get-last-token-id)
  (ok (var-get last-token-id))
)

;; Read-only: get token URI (SIP-009, but since metadata is on-chain, return none or a string)
(define-read-only (get-token-uri (token-id uint))
  (ok none)
)

;; Read-only: get owner (SIP-009)
(define-read-only (get-owner (token-id uint))
  (ok (map-get? token-owners token-id))
)

;; Read-only: get metadata
(define-read-only (get-metadata (token-id uint))
  (ok (map-get? token-metadata token-id))
)

;; Read-only: get ownership history
(define-read-only (get-history (token-id uint))
  (ok (map-get? ownership-history token-id))
)

;; Read-only: get admin
(define-read-only (get-admin)
  (ok (var-get admin))
)

;; Read-only: check if paused
(define-read-only (is-paused)
  (ok (var-get paused))
)

;; Read-only: check if property exists
(define-read-only (property-exists (location (string-ascii 256)) (boundaries (string-ascii 1024)))
  (let ((property-hash (compute-property-hash location boundaries)))
    (ok (is-some (map-get? property-hashes property-hash)))
  )
)
