;; Global Patent Licensing Marketplace with AI Valuation
;; A decentralized platform for patent licensing with AI-powered valuation

;; Constants
(define-constant contract-owner tx-sender)
(define-constant err-owner-only (err u300))
(define-constant err-not-found (err u301))
(define-constant err-unauthorized (err u302))
(define-constant err-already-exists (err u303))
(define-constant err-invalid-price (err u304))
(define-constant err-insufficient-funds (err u305))
(define-constant err-already-licensed (err u306))
(define-constant err-invalid-input (err u307))
(define-constant err-license-expired (err u308))
(define-constant err-invalid-valuation (err u309))
(define-constant err-patent-not-active (err u310))
(define-constant err-dispute-exists (err u311))
(define-constant err-invalid-status (err u312))

;; Data Variables
(define-data-var platform-fee-percentage uint u2) ;; 2% platform fee
(define-data-var next-patent-id uint u1)
(define-data-var next-license-id uint u1)
(define-data-var next-valuation-id uint u1)
(define-data-var next-dispute-id uint u1)
(define-data-var total-platform-revenue uint u0)
(define-data-var ai-oracle principal tx-sender) ;; AI oracle address

;; Patent Status
(define-constant STATUS-PENDING "pending")
(define-constant STATUS-ACTIVE "active")
(define-constant STATUS-SUSPENDED "suspended")
(define-constant STATUS-EXPIRED "expired")

;; License Types
(define-constant LICENSE-EXCLUSIVE "exclusive")
(define-constant LICENSE-NON-EXCLUSIVE "non-exclusive")
(define-constant LICENSE-TERRITORY "territory")

;; Data Maps

;; Patents Registry
(define-map patents
  { patent-id: uint }
  {
    owner: principal,
    patent-number: (string-ascii 64),
    title: (string-ascii 256),
    description: (string-utf8 1024),
    jurisdiction: (string-ascii 64),
    filing-date: uint,
    expiry-date: uint,
    technology-category: (string-ascii 64),
    ipfs-document-hash: (string-ascii 128),
    status: (string-ascii 32),
    is-licensable: bool,
    base-price: uint,
    total-licenses-sold: uint,
    total-revenue: uint,
    created-at: uint
  }
)

;; AI Valuations
(define-map patent-valuations
  { valuation-id: uint }
  {
    patent-id: uint,
    ai-estimated-value: uint,
    market-comparables: uint,
    innovation-score: uint,
    market-potential-score: uint,
    legal-strength-score: uint,
    confidence-level: uint,
    valuation-timestamp: uint,
    oracle-address: principal,
    is-active: bool
  }
)

;; Latest Valuation Mapping
(define-map latest-valuation
  { patent-id: uint }
  { valuation-id: uint }
)

;; License Agreements
(define-map license-agreements
  { license-id: uint }
  {
    patent-id: uint,
    licensor: principal,
    licensee: principal,
    license-type: (string-ascii 32),
    territory: (string-ascii 128),
    start-date: uint,
    end-date: uint,
    license-fee: uint,
    royalty-percentage: uint,
    is-exclusive: bool,
    is-active: bool,
    terms-hash: (string-ascii 128)
  }
)

;; Active Licenses per Patent
(define-map patent-licenses
  { patent-id: uint, licensee: principal }
  {
    license-id: uint,
    end-date: uint,
    is-exclusive: bool
  }
)

;; Royalty Payments Tracking
(define-map royalty-payments
  { license-id: uint, payment-id: uint }
  {
    amount: uint,
    payment-date: uint,
    reporting-period-start: uint,
    reporting-period-end: uint,
    units-sold: uint,
    verified: bool
  }
)

;; Payment Counter per License
(define-map license-payment-count
  { license-id: uint }
  { count: uint }
)

;; Patent Disputes
(define-map patent-disputes
  { dispute-id: uint }
  {
    patent-id: uint,
    claimant: principal,
    defendant: principal,
    dispute-type: (string-ascii 64),
    description: (string-utf8 512),
    evidence-hash: (string-ascii 128),
    status: (string-ascii 32),
    filed-at: uint,
    resolved-at: uint,
    resolution: (string-utf8 512)
  }
)

;; Patent Portfolio Management
(define-map owner-portfolios
  { owner: principal }
  {
    total-patents: uint,
    active-patents: uint,
    total-revenue: uint,
    total-licenses-granted: uint
  }
)

;; Licensee Records
(define-map licensee-records
  { licensee: principal }
  {
    total-licenses: uint,
    active-licenses: uint,
    total-spent: uint,
    reputation-score: uint
  }
)

;; Technology Transfer Requests
(define-map transfer-requests
  { patent-id: uint, requestor: principal }
  {
    offer-amount: uint,
    terms: (string-utf8 256),
    status: (string-ascii 32),
    requested-at: uint,
    expires-at: uint
  }
)

;; Patent Citations (prior art references)
(define-map patent-citations
  { citing-patent-id: uint, cited-patent-id: uint }
  {
    citation-type: (string-ascii 32),
    relevance-score: uint
  }
)

;; Market Analytics
(define-map technology-market-stats
  { category: (string-ascii 64) }
  {
    total-patents: uint,
    avg-valuation: uint,
    total-transactions: uint,
    last-updated: uint
  }
)

;; Read-only functions

(define-read-only (get-patent (patent-id uint))
  (map-get? patents { patent-id: patent-id })
)

(define-read-only (get-valuation (valuation-id uint))
  (map-get? patent-valuations { valuation-id: valuation-id })
)

(define-read-only (get-latest-valuation (patent-id uint))
  (match (map-get? latest-valuation { patent-id: patent-id })
    valuation-ref
      (map-get? patent-valuations { valuation-id: (get valuation-id valuation-ref) })
    none
  )
)

(define-read-only (get-license (license-id uint))
  (map-get? license-agreements { license-id: license-id })
)

(define-read-only (get-patent-license (patent-id uint) (licensee principal))
  (map-get? patent-licenses { patent-id: patent-id, licensee: licensee })
)

(define-read-only (has-valid-license (patent-id uint) (licensee principal) (current-time uint))
  (match (get-patent-license patent-id licensee)
    license-info
      (if (and 
            (>= (get end-date license-info) current-time)
            (is-some (get-license (get license-id license-info))))
        (ok true)
        (ok false))
    (ok false)
  )
)

(define-read-only (get-dispute (dispute-id uint))
  (map-get? patent-disputes { dispute-id: dispute-id })
)

(define-read-only (get-owner-portfolio (owner principal))
  (default-to 
    { total-patents: u0, active-patents: u0, total-revenue: u0, total-licenses-granted: u0 }
    (map-get? owner-portfolios { owner: owner })
  )
)

(define-read-only (get-licensee-record (licensee principal))
  (default-to 
    { total-licenses: u0, active-licenses: u0, total-spent: u0, reputation-score: u100 }
    (map-get? licensee-records { licensee: licensee })
  )
)

(define-read-only (get-transfer-request (patent-id uint) (requestor principal))
  (map-get? transfer-requests { patent-id: patent-id, requestor: requestor })
)

(define-read-only (get-technology-stats (category (string-ascii 64)))
  (map-get? technology-market-stats { category: category })
)

(define-read-only (calculate-license-fee (base-price uint) (ai-value uint))
  (/ (+ base-price ai-value) u2)
)

(define-read-only (get-platform-fee)
  (var-get platform-fee-percentage)
)

;; Public functions

(define-public (register-patent
  (patent-number (string-ascii 64))
  (title (string-ascii 256))
  (description (string-utf8 1024))
  (jurisdiction (string-ascii 64))
  (filing-date uint)
  (expiry-date uint)
  (technology-category (string-ascii 64))
  (ipfs-document-hash (string-ascii 128))
  (base-price uint)
  (timestamp uint))
  
  (let
    (
      (patent-id (var-get next-patent-id))
    )
    
    ;; Validate inputs
    (asserts! (> (len patent-number) u0) err-invalid-input)
    (asserts! (> (len title) u0) err-invalid-input)
    (asserts! (> expiry-date filing-date) err-invalid-input)
    (asserts! (> expiry-date timestamp) err-invalid-input)
    (asserts! (>= base-price u0) err-invalid-input)
    
    ;; Register patent
    (map-set patents
      { patent-id: patent-id }
      {
        owner: tx-sender,
        patent-number: patent-number,
        title: title,
        description: description,
        jurisdiction: jurisdiction,
        filing-date: filing-date,
        expiry-date: expiry-date,
        technology-category: technology-category,
        ipfs-document-hash: ipfs-document-hash,
        status: STATUS-ACTIVE,
        is-licensable: true,
        base-price: base-price,
        total-licenses-sold: u0,
        total-revenue: u0,
        created-at: timestamp
      }
    )
    
    ;; Update owner portfolio
    (match (map-get? owner-portfolios { owner: tx-sender })
      existing-portfolio
        (map-set owner-portfolios
          { owner: tx-sender }
          {
            total-patents: (+ (get total-patents existing-portfolio) u1),
            active-patents: (+ (get active-patents existing-portfolio) u1),
            total-revenue: (get total-revenue existing-portfolio),
            total-licenses-granted: (get total-licenses-granted existing-portfolio)
          }
        )
      (map-set owner-portfolios
        { owner: tx-sender }
        { total-patents: u1, active-patents: u1, total-revenue: u0, total-licenses-granted: u0 }
      )
    )
    
    ;; Update technology market stats
    (match (map-get? technology-market-stats { category: technology-category })
      existing-stats
        (map-set technology-market-stats
          { category: technology-category }
          (merge existing-stats 
            { 
              total-patents: (+ (get total-patents existing-stats) u1),
              last-updated: timestamp
            }
          )
        )
      (map-set technology-market-stats
        { category: technology-category }
        { total-patents: u1, avg-valuation: u0, total-transactions: u0, last-updated: timestamp }
      )
    )
    
    ;; Increment patent ID
    (var-set next-patent-id (+ patent-id u1))
    
    (ok patent-id)
  )
)

(define-public (submit-ai-valuation
  (patent-id uint)
  (ai-estimated-value uint)
  (market-comparables uint)
  (innovation-score uint)
  (market-potential-score uint)
  (legal-strength-score uint)
  (confidence-level uint)
  (timestamp uint))
  
  (let
    (
      (patent (unwrap! (get-patent patent-id) err-not-found))
      (valuation-id (var-get next-valuation-id))
    )
    
    ;; Only AI oracle can submit valuations
    (asserts! (is-eq tx-sender (var-get ai-oracle)) err-unauthorized)
    
    ;; Validate scores (0-100)
    (asserts! (<= innovation-score u100) err-invalid-valuation)
    (asserts! (<= market-potential-score u100) err-invalid-valuation)
    (asserts! (<= legal-strength-score u100) err-invalid-valuation)
    (asserts! (<= confidence-level u100) err-invalid-valuation)
    
    ;; Create valuation record
    (map-set patent-valuations
      { valuation-id: valuation-id }
      {
        patent-id: patent-id,
        ai-estimated-value: ai-estimated-value,
        market-comparables: market-comparables,
        innovation-score: innovation-score,
        market-potential-score: market-potential-score,
        legal-strength-score: legal-strength-score,
        confidence-level: confidence-level,
        valuation-timestamp: timestamp,
        oracle-address: tx-sender,
        is-active: true
      }
    )
    
    ;; Update latest valuation reference
    (map-set latest-valuation
      { patent-id: patent-id }
      { valuation-id: valuation-id }
    )
    
    ;; Update technology market average
    (match (map-get? technology-market-stats { category: (get technology-category patent) })
      existing-stats
        (let
          (
            (new-avg (/ (+ (* (get avg-valuation existing-stats) (get total-patents existing-stats)) ai-estimated-value)
                       (+ (get total-patents existing-stats) u1)))
          )
          (map-set technology-market-stats
            { category: (get technology-category patent) }
            (merge existing-stats { avg-valuation: new-avg, last-updated: timestamp })
          )
        )
      true
    )
    
    ;; Increment valuation ID
    (var-set next-valuation-id (+ valuation-id u1))
    
    (ok valuation-id)
  )
)

(define-public (create-license-agreement
  (patent-id uint)
  (licensee principal)
  (license-type (string-ascii 32))
  (territory (string-ascii 128))
  (duration uint)
  (license-fee uint)
  (royalty-percentage uint)
  (is-exclusive bool)
  (terms-hash (string-ascii 128))
  (current-time uint))
  
  (let
    (
      (patent (unwrap! (get-patent patent-id) err-not-found))
      (license-id (var-get next-license-id))
      (end-date (+ current-time duration))
      (platform-fee (/ (* license-fee (var-get platform-fee-percentage)) u100))
      (owner-payment (- license-fee platform-fee))
    )
    
    ;; Validate patent owner
    (asserts! (is-eq tx-sender (get owner patent)) err-unauthorized)
    (asserts! (get is-licensable patent) err-patent-not-active)
    (asserts! (> (get expiry-date patent) current-time) err-license-expired)
    
    ;; Check for existing exclusive license if this is exclusive
    (if is-exclusive
      (asserts! (is-eq (get total-licenses-sold patent) u0) err-already-licensed)
      true
    )
    
    ;; Validate royalty percentage
    (asserts! (<= royalty-percentage u100) err-invalid-input)
    
    ;; Create license agreement
    (map-set license-agreements
      { license-id: license-id }
      {
        patent-id: patent-id,
        licensor: tx-sender,
        licensee: licensee,
        license-type: license-type,
        territory: territory,
        start-date: current-time,
        end-date: end-date,
        license-fee: license-fee,
        royalty-percentage: royalty-percentage,
        is-exclusive: is-exclusive,
        is-active: true,
        terms-hash: terms-hash
      }
    )
    
    ;; Map patent to licensee
    (map-set patent-licenses
      { patent-id: patent-id, licensee: licensee }
      {
        license-id: license-id,
        end-date: end-date,
        is-exclusive: is-exclusive
      }
    )
    
    ;; Initialize payment counter
    (map-set license-payment-count
      { license-id: license-id }
      { count: u0 }
    )
    
    ;; Update patent stats
    (map-set patents
      { patent-id: patent-id }
      (merge patent 
        { 
          total-licenses-sold: (+ (get total-licenses-sold patent) u1),
          total-revenue: (+ (get total-revenue patent) license-fee)
        }
      )
    )
    
    ;; Update owner portfolio
    (let
      (
        (portfolio (get-owner-portfolio tx-sender))
      )
      (map-set owner-portfolios
        { owner: tx-sender }
        (merge portfolio 
          {
            total-revenue: (+ (get total-revenue portfolio) owner-payment),
            total-licenses-granted: (+ (get total-licenses-granted portfolio) u1)
          }
        )
      )
    )
    
    ;; Update licensee records
    (match (map-get? licensee-records { licensee: licensee })
      existing-record
        (map-set licensee-records
          { licensee: licensee }
          {
            total-licenses: (+ (get total-licenses existing-record) u1),
            active-licenses: (+ (get active-licenses existing-record) u1),
            total-spent: (+ (get total-spent existing-record) license-fee),
            reputation-score: (get reputation-score existing-record)
          }
        )
      (map-set licensee-records
        { licensee: licensee }
        { total-licenses: u1, active-licenses: u1, total-spent: license-fee, reputation-score: u100 }
      )
    )
    
    ;; Update technology market stats
    (match (map-get? technology-market-stats { category: (get technology-category patent) })
      existing-stats
        (map-set technology-market-stats
          { category: (get technology-category patent) }
          (merge existing-stats 
            { 
              total-transactions: (+ (get total-transactions existing-stats) u1),
              last-updated: current-time
            }
          )
        )
      true
    )
    
    ;; Increment license ID
    (var-set next-license-id (+ license-id u1))
    
    (ok license-id)
  )
)

(define-public (purchase-license
  (license-id uint))
  
  (let
    (
      (license (unwrap! (get-license license-id) err-not-found))
      (patent-id (get patent-id license))
      (patent (unwrap! (get-patent patent-id) err-not-found))
      (license-fee (get license-fee license))
      (platform-fee (/ (* license-fee (var-get platform-fee-percentage)) u100))
      (owner-payment (- license-fee platform-fee))
    )
    
    ;; Verify licensee
    (asserts! (is-eq tx-sender (get licensee license)) err-unauthorized)
    (asserts! (get is-active license) err-invalid-status)
    
    ;; Transfer license fee to patent owner
    (try! (stx-transfer? owner-payment tx-sender (get licensor license)))
    
    ;; Transfer platform fee
    (try! (stx-transfer? platform-fee tx-sender contract-owner))
    (var-set total-platform-revenue (+ (var-get total-platform-revenue) platform-fee))
    
    (ok true)
  )
)

(define-public (submit-royalty-payment
  (license-id uint)
  (amount uint)
  (reporting-period-start uint)
  (reporting-period-end uint)
  (units-sold uint)
  (current-time uint))
  
  (let
    (
      (license (unwrap! (get-license license-id) err-not-found))
      (payment-counter (default-to { count: u0 } (map-get? license-payment-count { license-id: license-id })))
      (payment-id (get count payment-counter))
    )
    
    ;; Verify licensee
    (asserts! (is-eq tx-sender (get licensee license)) err-unauthorized)
    (asserts! (get is-active license) err-invalid-status)
    (asserts! (>= current-time (get start-date license)) err-invalid-input)
    (asserts! (<= current-time (get end-date license)) err-license-expired)
    
    ;; Transfer royalty payment to licensor
    (try! (stx-transfer? amount tx-sender (get licensor license)))
    
    ;; Record payment
    (map-set royalty-payments
      { license-id: license-id, payment-id: payment-id }
      {
        amount: amount,
        payment-date: current-time,
        reporting-period-start: reporting-period-start,
        reporting-period-end: reporting-period-end,
        units-sold: units-sold,
        verified: false
      }
    )
    
    ;; Update payment counter
    (map-set license-payment-count
      { license-id: license-id }
      { count: (+ payment-id u1) }
    )
    
    ;; Update patent revenue
    (let
      (
        (patent (unwrap! (get-patent (get patent-id license)) err-not-found))
      )
      (map-set patents
        { patent-id: (get patent-id license) }
        (merge patent { total-revenue: (+ (get total-revenue patent) amount) })
      )
    )
    
    (ok payment-id)
  )
)

(define-public (file-dispute
  (patent-id uint)
  (defendant principal)
  (dispute-type (string-ascii 64))
  (description (string-utf8 512))
  (evidence-hash (string-ascii 128))
  (timestamp uint))
  
  (let
    (
      (patent (unwrap! (get-patent patent-id) err-not-found))
      (dispute-id (var-get next-dispute-id))
    )
    
    ;; Create dispute record
    (map-set patent-disputes
      { dispute-id: dispute-id }
      {
        patent-id: patent-id,
        claimant: tx-sender,
        defendant: defendant,
        dispute-type: dispute-type,
        description: description,
        evidence-hash: evidence-hash,
        status: STATUS-PENDING,
        filed-at: timestamp,
        resolved-at: u0,
        resolution: u""
      }
    )
    
    ;; Increment dispute ID
    (var-set next-dispute-id (+ dispute-id u1))
    
    (ok dispute-id)
  )
)

(define-public (resolve-dispute
  (dispute-id uint)
  (resolution (string-utf8 512))
  (timestamp uint))
  
  (let
    (
      (dispute (unwrap! (get-dispute dispute-id) err-not-found))
    )
    
    ;; Only contract owner can resolve disputes
    (asserts! (is-eq tx-sender contract-owner) err-owner-only)
    
    ;; Update dispute
    (map-set patent-disputes
      { dispute-id: dispute-id }
      (merge dispute 
        {
          status: "resolved",
          resolved-at: timestamp,
          resolution: resolution
        }
      )
    )
    
    (ok true)
  )
)

(define-public (submit-transfer-request
  (patent-id uint)
  (offer-amount uint)
  (terms (string-utf8 256))
  (duration uint)
  (current-time uint))
  
  (let
    (
      (patent (unwrap! (get-patent patent-id) err-not-found))
      (expires-at (+ current-time duration))
    )
    
    (asserts! (> offer-amount u0) err-invalid-price)
    (asserts! (not (is-eq tx-sender (get owner patent))) err-unauthorized)
    
    ;; Create transfer request
    (map-set transfer-requests
      { patent-id: patent-id, requestor: tx-sender }
      {
        offer-amount: offer-amount,
        terms: terms,
        status: STATUS-PENDING,
        requested-at: current-time,
        expires-at: expires-at
      }
    )
    
    (ok true)
  )
)

(define-public (add-patent-citation
  (citing-patent-id uint)
  (cited-patent-id uint)
  (citation-type (string-ascii 32))
  (relevance-score uint))
  
  (let
    (
      (citing-patent (unwrap! (get-patent citing-patent-id) err-not-found))
      (cited-patent (unwrap! (get-patent cited-patent-id) err-not-found))
    )
    
    ;; Only patent owner can add citations
    (asserts! (is-eq tx-sender (get owner citing-patent)) err-unauthorized)
    (asserts! (not (is-eq citing-patent-id cited-patent-id)) err-invalid-input)
    (asserts! (<= relevance-score u100) err-invalid-input)
    
    ;; Add citation
    (map-set patent-citations
      { citing-patent-id: citing-patent-id, cited-patent-id: cited-patent-id }
      {
        citation-type: citation-type,
        relevance-score: relevance-score
      }
    )
    
    (ok true)
  )
)

(define-public (update-patent-status
  (patent-id uint)
  (new-status (string-ascii 32)))
  
  (let
    (
      (patent (unwrap! (get-patent patent-id) err-not-found))
    )
    
    ;; Only patent owner can update status
    (asserts! (is-eq tx-sender (get owner patent)) err-unauthorized)
    
    ;; Update status
    (map-set patents
      { patent-id: patent-id }
      (merge patent { status: new-status })
    )
    
    (ok true)
  )
)

(define-public (toggle-licensability
  (patent-id uint))
  
  (let
    (
      (patent (unwrap! (get-patent patent-id) err-not-found))
    )
    
    ;; Only patent owner can toggle
    (asserts! (is-eq tx-sender (get owner patent)) err-unauthorized)
    
    ;; Toggle licensability
    (map-set patents
      { patent-id: patent-id }
      (merge patent { is-licensable: (not (get is-licensable patent)) })
    )
    
    (ok true)
  )
)

;; Admin functions

(define-public (set-platform-fee (new-fee uint))
  (begin
    (asserts! (is-eq tx-sender contract-owner) err-owner-only)
    (asserts! (<= new-fee u10) err-invalid-input) ;; Max 10% fee
    (var-set platform-fee-percentage new-fee)
    (ok true)
  )
)

(define-public (set-ai-oracle (new-oracle principal))
  (begin
    (asserts! (is-eq tx-sender contract-owner) err-owner-only)
    (var-set ai-oracle new-oracle)
    (ok true)
  )
)

(define-public (get-total-platform-revenue-admin)
  (begin
    (asserts! (is-eq tx-sender contract-owner) err-owner-only)
    (ok (var-get total-platform-revenue))
  )
)