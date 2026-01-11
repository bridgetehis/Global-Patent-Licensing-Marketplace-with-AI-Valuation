import { describe, expect, it, beforeEach } from 'vitest';
import { Cl } from '@stacks/transactions';

const accounts = simnet.getAccounts();
const deployer = accounts.get('deployer')!;
const patentOwner1 = accounts.get('wallet_1')!;
const patentOwner2 = accounts.get('wallet_2')!;
const licensee1 = accounts.get('wallet_3')!;
const licensee2 = accounts.get('wallet_4')!;
const aiOracle = deployer; // AI oracle is deployer by default

describe('Global Patent Licensing Marketplace with AI Valuation', () => {
  
  beforeEach(() => {
    simnet.setEpoch('3.0');
  });

  describe('Patent Registration', () => {
    it('should allow user to register a patent', () => {
      const filingDate = 1704067200; // 2024-01-01
      const expiryDate = 1893456000; // 2030-01-01
      const timestamp = 1704067200;
      
      const { result } = simnet.callPublicFn(
        'Patent_Licensing',
        'register-patent',
        [
          Cl.stringAscii('US10234567B2'),
          Cl.stringAscii('Advanced AI Algorithm for Image Recognition'),
          Cl.stringUtf8('A novel deep learning approach for real-time image classification'),
          Cl.stringAscii('United States'),
          Cl.uint(filingDate),
          Cl.uint(expiryDate),
          Cl.stringAscii('Artificial Intelligence'),
          Cl.stringAscii('QmPatentHash123456789'),
          Cl.uint(5000000000), // 5000 STX base price
          Cl.uint(timestamp)
        ],
        patentOwner1
      );

      expect(result).toBeOk(Cl.uint(1));
    });

    it('should reject patent with invalid dates', () => {
      const filingDate = 1704067200;
      const expiryDate = 1704067200; // Same as filing date
      const timestamp = 1704067200;
      
      const { result } = simnet.callPublicFn(
        'Patent_Licensing',
        'register-patent',
        [
          Cl.stringAscii('US10234568B2'),
          Cl.stringAscii('Invalid Patent'),
          Cl.stringUtf8('This should fail'),
          Cl.stringAscii('United States'),
          Cl.uint(filingDate),
          Cl.uint(expiryDate),
          Cl.stringAscii('Technology'),
          Cl.stringAscii('QmInvalidHash'),
          Cl.uint(1000000),
          Cl.uint(timestamp)
        ],
        patentOwner1
      );

      const { result } = simnet.callPublicFn(
        'Patent_Licensing',
        'toggle-licensability',
        [Cl.uint(1)],
        patentOwner1
      );

      expect(result).toBeOk(Cl.bool(true));
    });

    it('should allow owner to update patent status', () => {
      const filingDate = 1704067200;
      const expiryDate = 1893456000;
      const timestamp = 1704067200;
      
      simnet.callPublicFn(
        'Patent_Licensing',
        'register-patent',
        [
          Cl.stringAscii('US10234585B2'),
          Cl.stringAscii('Status Update Test'),
          Cl.stringUtf8('Test status update'),
          Cl.stringAscii('United States'),
          Cl.uint(filingDate),
          Cl.uint(expiryDate),
          Cl.stringAscii('Technology'),
          Cl.stringAscii('QmStatusHash'),
          Cl.uint(1000000),
          Cl.uint(timestamp)
        ],
        patentOwner1
      );

      const { result } = simnet.callPublicFn(
        'Patent_Licensing',
        'update-patent-status',
        [Cl.uint(1), Cl.stringAscii('suspended')],
        patentOwner1
      );

      expect(result).toBeOk(Cl.bool(true));
    });

    it('should reject status update from non-owner', () => {
      const filingDate = 1704067200;
      const expiryDate = 1893456000;
      const timestamp = 1704067200;
      
      simnet.callPublicFn(
        'Patent_Licensing',
        'register-patent',
        [
          Cl.stringAscii('US10234586B2'),
          Cl.stringAscii('Protected Status'),
          Cl.stringUtf8('Owner only status update'),
          Cl.stringAscii('United States'),
          Cl.uint(filingDate),
          Cl.uint(expiryDate),
          Cl.stringAscii('Technology'),
          Cl.stringAscii('QmProtectedStatus'),
          Cl.uint(1000000),
          Cl.uint(timestamp)
        ],
        patentOwner1
      );

      const { result } = simnet.callPublicFn(
        'Patent_Licensing',
        'update-patent-status',
        [Cl.uint(1), Cl.stringAscii('expired')],
        patentOwner2 // Different owner
      );

      expect(result).toBeErr(Cl.uint(302)); // err-unauthorized
    });
  });

  describe('Transfer Requests', () => {
    it('should allow submitting transfer request', () => {
      const filingDate = 1704067200;
      const expiryDate = 1893456000;
      const timestamp = 1704067200;
      const requestTime = 1704240000;
      const duration = 2592000; // 30 days
      
      simnet.callPublicFn(
        'Patent_Licensing',
        'register-patent',
        [
          Cl.stringAscii('US10234587B2'),
          Cl.stringAscii('Transferable Patent'),
          Cl.stringUtf8('Available for transfer'),
          Cl.stringAscii('United States'),
          Cl.uint(filingDate),
          Cl.uint(expiryDate),
          Cl.stringAscii('Technology'),
          Cl.stringAscii('QmTransferHash'),
          Cl.uint(5000000),
          Cl.uint(timestamp)
        ],
        patentOwner1
      );

      const { result } = simnet.callPublicFn(
        'Patent_Licensing',
        'submit-transfer-request',
        [
          Cl.uint(1), // patent-id
          Cl.uint(10000000), // offer: 10 STX
          Cl.stringUtf8('Interested in acquiring this patent for commercial use'),
          Cl.uint(duration),
          Cl.uint(requestTime)
        ],
        licensee1
      );

      expect(result).toBeOk(Cl.bool(true));
    });

    it('should reject transfer request from owner', () => {
      const filingDate = 1704067200;
      const expiryDate = 1893456000;
      const timestamp = 1704067200;
      
      simnet.callPublicFn(
        'Patent_Licensing',
        'register-patent',
        [
          Cl.stringAscii('US10234588B2'),
          Cl.stringAscii('Own Patent'),
          Cl.stringUtf8('Cannot request transfer of own patent'),
          Cl.stringAscii('United States'),
          Cl.uint(filingDate),
          Cl.uint(expiryDate),
          Cl.stringAscii('Technology'),
          Cl.stringAscii('QmOwnHash'),
          Cl.uint(1000000),
          Cl.uint(timestamp)
        ],
        patentOwner1
      );

      const { result } = simnet.callPublicFn(
        'Patent_Licensing',
        'submit-transfer-request',
        [
          Cl.uint(1),
          Cl.uint(5000000),
          Cl.stringUtf8('Cannot request own patent'),
          Cl.uint(2592000),
          Cl.uint(1704240000)
        ],
        patentOwner1 // Same as owner
      );

      expect(result).toBeErr(Cl.uint(302)); // err-unauthorized
    });
  });

  describe('Patent Citations', () => {
    it('should allow adding patent citation', () => {
      const filingDate = 1704067200;
      const expiryDate = 1893456000;
      const timestamp = 1704067200;
      
      // Register two patents
      simnet.callPublicFn(
        'Patent_Licensing',
        'register-patent',
        [
          Cl.stringAscii('US10234589B2'),
          Cl.stringAscii('Original Patent'),
          Cl.stringUtf8('Prior art'),
          Cl.stringAscii('United States'),
          Cl.uint(filingDate),
          Cl.uint(expiryDate),
          Cl.stringAscii('Technology'),
          Cl.stringAscii('QmOriginalHash'),
          Cl.uint(1000000),
          Cl.uint(timestamp)
        ],
        patentOwner1
      );

      simnet.callPublicFn(
        'Patent_Licensing',
        'register-patent',
        [
          Cl.stringAscii('US10234590B2'),
          Cl.stringAscii('Citing Patent'),
          Cl.stringUtf8('Builds on prior art'),
          Cl.stringAscii('United States'),
          Cl.uint(filingDate),
          Cl.uint(expiryDate),
          Cl.stringAscii('Technology'),
          Cl.stringAscii('QmCitingHash'),
          Cl.uint(1500000),
          Cl.uint(timestamp)
        ],
        patentOwner2
      );

      const { result } = simnet.callPublicFn(
        'Patent_Licensing',
        'add-patent-citation',
        [
          Cl.uint(2), // citing patent
          Cl.uint(1), // cited patent
          Cl.stringAscii('prior-art'),
          Cl.uint(85) // relevance score
        ],
        patentOwner2
      );

      expect(result).toBeOk(Cl.bool(true));
    });

    it('should reject self-citation', () => {
      const filingDate = 1704067200;
      const expiryDate = 1893456000;
      const timestamp = 1704067200;
      
      simnet.callPublicFn(
        'Patent_Licensing',
        'register-patent',
        [
          Cl.stringAscii('US10234591B2'),
          Cl.stringAscii('Self-Citing Patent'),
          Cl.stringUtf8('Cannot cite itself'),
          Cl.stringAscii('United States'),
          Cl.uint(filingDate),
          Cl.uint(expiryDate),
          Cl.stringAscii('Technology'),
          Cl.stringAscii('QmSelfCiteHash'),
          Cl.uint(1000000),
          Cl.uint(timestamp)
        ],
        patentOwner1
      );

      const { result } = simnet.callPublicFn(
        'Patent_Licensing',
        'add-patent-citation',
        [
          Cl.uint(1), // same patent
          Cl.uint(1), // same patent
          Cl.stringAscii('self'),
          Cl.uint(100)
        ],
        patentOwner1
      );

      expect(result).toBeErr(Cl.uint(307)); // err-invalid-input
    });
  });

  describe('Platform Administration', () => {
    it('should allow owner to set platform fee', () => {
      const { result } = simnet.callPublicFn(
        'Patent_Licensing',
        'set-platform-fee',
        [Cl.uint(5)], // 5%
        deployer
      );

      expect(result).toBeOk(Cl.bool(true));
    });

    it('should reject fee update from non-owner', () => {
      const { result } = simnet.callPublicFn(
        'Patent_Licensing',
        'set-platform-fee',
        [Cl.uint(3)],
        patentOwner1
      );

      expect(result).toBeErr(Cl.uint(300)); // err-owner-only
    });

    it('should allow owner to set AI oracle', () => {
      const { result } = simnet.callPublicFn(
        'Patent_Licensing',
        'set-ai-oracle',
        [Cl.principal(patentOwner1)],
        deployer
      );

      expect(result).toBeOk(Cl.bool(true));
    });

    it('should reject oracle update from non-owner', () => {
      const { result } = simnet.callPublicFn(
        'Patent_Licensing',
        'set-ai-oracle',
        [Cl.principal(licensee1)],
        patentOwner1
      );

      expect(result).toBeErr(Cl.uint(300)); // err-owner-only
    });
  });

  describe('License Validation', () => {
    it('should verify valid license', () => {
      const filingDate = 1704067200;
      const expiryDate = 1893456000;
      const timestamp = 1704067200;
      const licenseStart = 1704240000;
      const checkTime = 1704326400; // Within license period
      
      simnet.callPublicFn(
        'Patent_Licensing',
        'register-patent',
        [
          Cl.stringAscii('US10234592B2'),
          Cl.stringAscii('Valid License Test'),
          Cl.stringUtf8('Testing license validation'),
          Cl.stringAscii('United States'),
          Cl.uint(filingDate),
          Cl.uint(expiryDate),
          Cl.stringAscii('Technology'),
          Cl.stringAscii('QmValidHash'),
          Cl.uint(1000000),
          Cl.uint(timestamp)
        ],
        patentOwner1
      );

      simnet.callPublicFn(
        'Patent_Licensing',
        'create-license-agreement',
        [
          Cl.uint(1),
          Cl.principal(licensee1),
          Cl.stringAscii('non-exclusive'),
          Cl.stringAscii('Global'),
          Cl.uint(31536000), // 1 year
          Cl.uint(500000),
          Cl.uint(5),
          Cl.bool(false),
          Cl.stringAscii('QmValidTerms'),
          Cl.uint(licenseStart)
        ],
        patentOwner1
      );

      const { result } = simnet.callReadOnlyFn(
        'Patent_Licensing',
        'has-valid-license',
        [
          Cl.uint(1), // patent-id
          Cl.principal(licensee1),
          Cl.uint(checkTime)
        ],
        licensee1
      );

      expect(result).toBeOk(Cl.bool(true));
    });
  });
});
Cl.uint(timestamp)
        ],
        patentOwner1
      );

      expect(result).toBeErr(Cl.uint(307)); // err-invalid-input
    });

    it('should reject patent with empty patent number', () => {
      const filingDate = 1704067200;
      const expiryDate = 1893456000;
      const timestamp = 1704067200;
      
      const { result } = simnet.callPublicFn(
        'Patent_Licensing',
        'register-patent',
        [
          Cl.stringAscii(''),
          Cl.stringAscii('Patent Without Number'),
          Cl.stringUtf8('Description here'),
          Cl.stringAscii('United States'),
          Cl.uint(filingDate),
          Cl.uint(expiryDate),
          Cl.stringAscii('Technology'),
          Cl.stringAscii('QmHash123'),
          Cl.uint(1000000),
          Cl.uint(timestamp)
        ],
        patentOwner1
      );

      expect(result).toBeErr(Cl.uint(307)); // err-invalid-input
    });

    it('should update owner portfolio after registration', () => {
      const filingDate = 1704067200;
      const expiryDate = 1893456000;
      const timestamp = 1704067200;
      
      simnet.callPublicFn(
        'Patent_Licensing',
        'register-patent',
        [
          Cl.stringAscii('US10234569B2'),
          Cl.stringAscii('Blockchain Innovation'),
          Cl.stringUtf8('A new consensus mechanism'),
          Cl.stringAscii('United States'),
          Cl.uint(filingDate),
          Cl.uint(expiryDate),
          Cl.stringAscii('Blockchain'),
          Cl.stringAscii('QmBlockchainHash'),
          Cl.uint(3000000),
          Cl.uint(timestamp)
        ],
        patentOwner1
      );

      const { result } = simnet.callReadOnlyFn(
        'Patent_Licensing',
        'get-owner-portfolio',
        [Cl.principal(patentOwner1)],
        patentOwner1
      );

      expect(Cl.prettyPrint(result)).toContain('total-patents: u1');
      expect(Cl.prettyPrint(result)).toContain('active-patents: u1');
    });
  });

  describe('AI Valuation', () => {
    it('should allow AI oracle to submit valuation', () => {
      const filingDate = 1704067200;
      const expiryDate = 1893456000;
      const timestamp = 1704067200;
      const valuationTime = 1704153600;
      
      // Register patent first
      simnet.callPublicFn(
        'Patent_Licensing',
        'register-patent',
        [
          Cl.stringAscii('US10234570B2'),
          Cl.stringAscii('Quantum Computing Method'),
          Cl.stringUtf8('Revolutionary quantum algorithm'),
          Cl.stringAscii('United States'),
          Cl.uint(filingDate),
          Cl.uint(expiryDate),
          Cl.stringAscii('Quantum Computing'),
          Cl.stringAscii('QmQuantumHash'),
          Cl.uint(10000000000), // 10000 STX
          Cl.uint(timestamp)
        ],
        patentOwner1
      );

      // Submit AI valuation
      const { result } = simnet.callPublicFn(
        'Patent_Licensing',
        'submit-ai-valuation',
        [
          Cl.uint(1), // patent-id
          Cl.uint(15000000000), // AI estimated value: 15000 STX
          Cl.uint(12000000000), // Market comparables: 12000 STX
          Cl.uint(95), // Innovation score
          Cl.uint(88), // Market potential
          Cl.uint(92), // Legal strength
          Cl.uint(85), // Confidence level
          Cl.uint(valuationTime)
        ],
        aiOracle
      );

      expect(result).toBeOk(Cl.uint(1)); // valuation-id
    });

    it('should reject valuation from non-oracle', () => {
      const filingDate = 1704067200;
      const expiryDate = 1893456000;
      const timestamp = 1704067200;
      
      simnet.callPublicFn(
        'Patent_Licensing',
        'register-patent',
        [
          Cl.stringAscii('US10234571B2'),
          Cl.stringAscii('Test Patent'),
          Cl.stringUtf8('Test description'),
          Cl.stringAscii('United States'),
          Cl.uint(filingDate),
          Cl.uint(expiryDate),
          Cl.stringAscii('Technology'),
          Cl.stringAscii('QmTestHash'),
          Cl.uint(1000000),
          Cl.uint(timestamp)
        ],
        patentOwner1
      );

      const { result } = simnet.callPublicFn(
        'Patent_Licensing',
        'submit-ai-valuation',
        [
          Cl.uint(1),
          Cl.uint(2000000),
          Cl.uint(1800000),
          Cl.uint(70),
          Cl.uint(65),
          Cl.uint(75),
          Cl.uint(80),
          Cl.uint(1704153600)
        ],
        patentOwner2 // Not the oracle
      );

      expect(result).toBeErr(Cl.uint(302)); // err-unauthorized
    });

    it('should reject valuation with invalid scores', () => {
      const filingDate = 1704067200;
      const expiryDate = 1893456000;
      const timestamp = 1704067200;
      
      simnet.callPublicFn(
        'Patent_Licensing',
        'register-patent',
        [
          Cl.stringAscii('US10234572B2'),
          Cl.stringAscii('Another Patent'),
          Cl.stringUtf8('Description'),
          Cl.stringAscii('United States'),
          Cl.uint(filingDate),
          Cl.uint(expiryDate),
          Cl.stringAscii('Technology'),
          Cl.stringAscii('QmHash456'),
          Cl.uint(1000000),
          Cl.uint(timestamp)
        ],
        patentOwner1
      );

      const { result } = simnet.callPublicFn(
        'Patent_Licensing',
        'submit-ai-valuation',
        [
          Cl.uint(1),
          Cl.uint(2000000),
          Cl.uint(1800000),
          Cl.uint(150), // Invalid: over 100
          Cl.uint(65),
          Cl.uint(75),
          Cl.uint(80),
          Cl.uint(1704153600)
        ],
        aiOracle
      );

      expect(result).toBeErr(Cl.uint(309)); // err-invalid-valuation
    });

    it('should retrieve latest valuation', () => {
      const filingDate = 1704067200;
      const expiryDate = 1893456000;
      const timestamp = 1704067200;
      
      simnet.callPublicFn(
        'Patent_Licensing',
        'register-patent',
        [
          Cl.stringAscii('US10234573B2'),
          Cl.stringAscii('Valued Patent'),
          Cl.stringUtf8('Will be valued'),
          Cl.stringAscii('United States'),
          Cl.uint(filingDate),
          Cl.uint(expiryDate),
          Cl.stringAscii('Software'),
          Cl.stringAscii('QmValueHash'),
          Cl.uint(5000000),
          Cl.uint(timestamp)
        ],
        patentOwner1
      );

      simnet.callPublicFn(
        'Patent_Licensing',
        'submit-ai-valuation',
        [
          Cl.uint(1),
          Cl.uint(8000000),
          Cl.uint(7500000),
          Cl.uint(80),
          Cl.uint(75),
          Cl.uint(85),
          Cl.uint(90),
          Cl.uint(1704153600)
        ],
        aiOracle
      );

      const { result } = simnet.callReadOnlyFn(
        'Patent_Licensing',
        'get-latest-valuation',
        [Cl.uint(1)],
        patentOwner1
      );

      expect(result).toBeSome();
    });
  });

  describe('License Agreement Creation', () => {
    it('should allow patent owner to create license agreement', () => {
      const filingDate = 1704067200;
      const expiryDate = 1893456000;
      const timestamp = 1704067200;
      const licenseStart = 1704240000;
      const duration = 31536000; // 1 year
      
      // Register patent
      simnet.callPublicFn(
        'Patent_Licensing',
        'register-patent',
        [
          Cl.stringAscii('US10234574B2'),
          Cl.stringAscii('Licensable Patent'),
          Cl.stringUtf8('Ready for licensing'),
          Cl.stringAscii('United States'),
          Cl.uint(filingDate),
          Cl.uint(expiryDate),
          Cl.stringAscii('Medical Device'),
          Cl.stringAscii('QmLicenseHash'),
          Cl.uint(3000000000), // 3000 STX
          Cl.uint(timestamp)
        ],
        patentOwner1
      );

      // Create license agreement
      const { result } = simnet.callPublicFn(
        'Patent_Licensing',
        'create-license-agreement',
        [
          Cl.uint(1), // patent-id
          Cl.principal(licensee1),
          Cl.stringAscii('non-exclusive'),
          Cl.stringAscii('North America'),
          Cl.uint(duration),
          Cl.uint(2000000000), // 2000 STX license fee
          Cl.uint(5), // 5% royalty
          Cl.bool(false), // non-exclusive
          Cl.stringAscii('QmTermsHash123'),
          Cl.uint(licenseStart)
        ],
        patentOwner1
      );

      expect(result).toBeOk(Cl.uint(1)); // license-id
    });

    it('should reject license creation from non-owner', () => {
      const filingDate = 1704067200;
      const expiryDate = 1893456000;
      const timestamp = 1704067200;
      
      simnet.callPublicFn(
        'Patent_Licensing',
        'register-patent',
        [
          Cl.stringAscii('US10234575B2'),
          Cl.stringAscii('Protected Patent'),
          Cl.stringUtf8('Owner only'),
          Cl.stringAscii('United States'),
          Cl.uint(filingDate),
          Cl.uint(expiryDate),
          Cl.stringAscii('Technology'),
          Cl.stringAscii('QmProtectedHash'),
          Cl.uint(1000000),
          Cl.uint(timestamp)
        ],
        patentOwner1
      );

      const { result } = simnet.callPublicFn(
        'Patent_Licensing',
        'create-license-agreement',
        [
          Cl.uint(1),
          Cl.principal(licensee1),
          Cl.stringAscii('non-exclusive'),
          Cl.stringAscii('Europe'),
          Cl.uint(31536000),
          Cl.uint(500000),
          Cl.uint(10),
          Cl.bool(false),
          Cl.stringAscii('QmUnauthorizedTerms'),
          Cl.uint(1704240000)
        ],
        patentOwner2 // Different owner
      );

      expect(result).toBeErr(Cl.uint(302)); // err-unauthorized
    });

    it('should reject royalty percentage over 100', () => {
      const filingDate = 1704067200;
      const expiryDate = 1893456000;
      const timestamp = 1704067200;
      
      simnet.callPublicFn(
        'Patent_Licensing',
        'register-patent',
        [
          Cl.stringAscii('US10234576B2'),
          Cl.stringAscii('Test Patent'),
          Cl.stringUtf8('Test'),
          Cl.stringAscii('United States'),
          Cl.uint(filingDate),
          Cl.uint(expiryDate),
          Cl.stringAscii('Technology'),
          Cl.stringAscii('QmTestHash789'),
          Cl.uint(1000000),
          Cl.uint(timestamp)
        ],
        patentOwner1
      );

      const { result } = simnet.callPublicFn(
        'Patent_Licensing',
        'create-license-agreement',
        [
          Cl.uint(1),
          Cl.principal(licensee1),
          Cl.stringAscii('non-exclusive'),
          Cl.stringAscii('Worldwide'),
          Cl.uint(31536000),
          Cl.uint(500000),
          Cl.uint(150), // Invalid: over 100%
          Cl.bool(false),
          Cl.stringAscii('QmInvalidRoyalty'),
          Cl.uint(1704240000)
        ],
        patentOwner1
      );

      expect(result).toBeErr(Cl.uint(307)); // err-invalid-input
    });

    it('should update patent stats after license creation', () => {
      const filingDate = 1704067200;
      const expiryDate = 1893456000;
      const timestamp = 1704067200;
      
      simnet.callPublicFn(
        'Patent_Licensing',
        'register-patent',
        [
          Cl.stringAscii('US10234577B2'),
          Cl.stringAscii('Stats Test Patent'),
          Cl.stringUtf8('Testing statistics'),
          Cl.stringAscii('United States'),
          Cl.uint(filingDate),
          Cl.uint(expiryDate),
          Cl.stringAscii('Technology'),
          Cl.stringAscii('QmStatsHash'),
          Cl.uint(1000000),
          Cl.uint(timestamp)
        ],
        patentOwner1
      );

      simnet.callPublicFn(
        'Patent_Licensing',
        'create-license-agreement',
        [
          Cl.uint(1),
          Cl.principal(licensee1),
          Cl.stringAscii('non-exclusive'),
          Cl.stringAscii('Asia'),
          Cl.uint(31536000),
          Cl.uint(800000),
          Cl.uint(8),
          Cl.bool(false),
          Cl.stringAscii('QmStatsTerms'),
          Cl.uint(1704240000)
        ],
        patentOwner1
      );

      const { result } = simnet.callReadOnlyFn(
        'Patent_Licensing',
        'get-patent',
        [Cl.uint(1)],
        patentOwner1
      );

      const patent = result.expectSome();
      expect(Cl.prettyPrint(patent)).toContain('total-licenses-sold: u1');
    });
  });

  describe('License Purchase', () => {
    it('should allow licensee to purchase license', () => {
      const filingDate = 1704067200;
      const expiryDate = 1893456000;
      const timestamp = 1704067200;
      
      // Register and create license
      simnet.callPublicFn(
        'Patent_Licensing',
        'register-patent',
        [
          Cl.stringAscii('US10234578B2'),
          Cl.stringAscii('Purchasable Patent'),
          Cl.stringUtf8('Ready for purchase'),
          Cl.stringAscii('United States'),
          Cl.uint(filingDate),
          Cl.uint(expiryDate),
          Cl.stringAscii('Technology'),
          Cl.stringAscii('QmPurchaseHash'),
          Cl.uint(1000000),
          Cl.uint(timestamp)
        ],
        patentOwner1
      );

      simnet.callPublicFn(
        'Patent_Licensing',
        'create-license-agreement',
        [
          Cl.uint(1),
          Cl.principal(licensee1),
          Cl.stringAscii('non-exclusive'),
          Cl.stringAscii('Global'),
          Cl.uint(31536000),
          Cl.uint(500000),
          Cl.uint(5),
          Cl.bool(false),
          Cl.stringAscii('QmPurchaseTerms'),
          Cl.uint(1704240000)
        ],
        patentOwner1
      );

      // Purchase license
      const { result } = simnet.callPublicFn(
        'Patent_Licensing',
        'purchase-license',
        [Cl.uint(1)], // license-id
        licensee1
      );

      expect(result).toBeOk(Cl.bool(true));
    });

    it('should reject purchase from non-licensee', () => {
      const filingDate = 1704067200;
      const expiryDate = 1893456000;
      const timestamp = 1704067200;
      
      simnet.callPublicFn(
        'Patent_Licensing',
        'register-patent',
        [
          Cl.stringAscii('US10234579B2'),
          Cl.stringAscii('Restricted Purchase'),
          Cl.stringUtf8('Only designated licensee'),
          Cl.stringAscii('United States'),
          Cl.uint(filingDate),
          Cl.uint(expiryDate),
          Cl.stringAscii('Technology'),
          Cl.stringAscii('QmRestrictedHash'),
          Cl.uint(1000000),
          Cl.uint(timestamp)
        ],
        patentOwner1
      );

      simnet.callPublicFn(
        'Patent_Licensing',
        'create-license-agreement',
        [
          Cl.uint(1),
          Cl.principal(licensee1),
          Cl.stringAscii('exclusive'),
          Cl.stringAscii('North America'),
          Cl.uint(31536000),
          Cl.uint(2000000),
          Cl.uint(10),
          Cl.bool(true),
          Cl.stringAscii('QmExclusiveTerms'),
          Cl.uint(1704240000)
        ],
        patentOwner1
      );

      const { result } = simnet.callPublicFn(
        'Patent_Licensing',
        'purchase-license',
        [Cl.uint(1)],
        licensee2 // Different licensee
      );

      expect(result).toBeErr(Cl.uint(302)); // err-unauthorized
    });
  });

  describe('Royalty Payments', () => {
    it('should allow licensee to submit royalty payment', () => {
      const filingDate = 1704067200;
      const expiryDate = 1893456000;
      const timestamp = 1704067200;
      const licenseStart = 1704240000;
      const reportStart = 1704240000;
      const reportEnd = 1706918400; // 1 month later
      const paymentTime = 1706918400;
      
      // Setup license
      simnet.callPublicFn(
        'Patent_Licensing',
        'register-patent',
        [
          Cl.stringAscii('US10234580B2'),
          Cl.stringAscii('Royalty Patent'),
          Cl.stringUtf8('Generates royalties'),
          Cl.stringAscii('United States'),
          Cl.uint(filingDate),
          Cl.uint(expiryDate),
          Cl.stringAscii('Technology'),
          Cl.stringAscii('QmRoyaltyHash'),
          Cl.uint(1000000),
          Cl.uint(timestamp)
        ],
        patentOwner1
      );

      simnet.callPublicFn(
        'Patent_Licensing',
        'create-license-agreement',
        [
          Cl.uint(1),
          Cl.principal(licensee1),
          Cl.stringAscii('non-exclusive'),
          Cl.stringAscii('Worldwide'),
          Cl.uint(31536000),
          Cl.uint(500000),
          Cl.uint(10),
          Cl.bool(false),
          Cl.stringAscii('QmRoyaltyTerms'),
          Cl.uint(licenseStart)
        ],
        patentOwner1
      );

      simnet.callPublicFn(
        'Patent_Licensing',
        'purchase-license',
        [Cl.uint(1)],
        licensee1
      );

      // Submit royalty payment
      const { result } = simnet.callPublicFn(
        'Patent_Licensing',
        'submit-royalty-payment',
        [
          Cl.uint(1), // license-id
          Cl.uint(100000), // royalty amount
          Cl.uint(reportStart),
          Cl.uint(reportEnd),
          Cl.uint(1000), // units sold
          Cl.uint(paymentTime)
        ],
        licensee1
      );

      expect(result).toBeOk(Cl.uint(0)); // payment-id
    });

    it('should reject royalty payment from non-licensee', () => {
      const filingDate = 1704067200;
      const expiryDate = 1893456000;
      const timestamp = 1704067200;
      
      simnet.callPublicFn(
        'Patent_Licensing',
        'register-patent',
        [
          Cl.stringAscii('US10234581B2'),
          Cl.stringAscii('Protected Royalty'),
          Cl.stringUtf8('Licensee only'),
          Cl.stringAscii('United States'),
          Cl.uint(filingDate),
          Cl.uint(expiryDate),
          Cl.stringAscii('Technology'),
          Cl.stringAscii('QmProtectedRoyalty'),
          Cl.uint(1000000),
          Cl.uint(timestamp)
        ],
        patentOwner1
      );

      simnet.callPublicFn(
        'Patent_Licensing',
        'create-license-agreement',
        [
          Cl.uint(1),
          Cl.principal(licensee1),
          Cl.stringAscii('non-exclusive'),
          Cl.stringAscii('Europe'),
          Cl.uint(31536000),
          Cl.uint(500000),
          Cl.uint(5),
          Cl.bool(false),
          Cl.stringAscii('QmProtectedTerms'),
          Cl.uint(1704240000)
        ],
        patentOwner1
      );

      const { result } = simnet.callPublicFn(
        'Patent_Licensing',
        'submit-royalty-payment',
        [
          Cl.uint(1),
          Cl.uint(50000),
          Cl.uint(1704240000),
          Cl.uint(1706918400),
          Cl.uint(500),
          Cl.uint(1706918400)
        ],
        licensee2 // Wrong licensee
      );

      expect(result).toBeErr(Cl.uint(302)); // err-unauthorized
    });
  });

  describe('Patent Disputes', () => {
    it('should allow filing a dispute', () => {
      const filingDate = 1704067200;
      const expiryDate = 1893456000;
      const timestamp = 1704067200;
      const disputeTime = 1704240000;
      
      simnet.callPublicFn(
        'Patent_Licensing',
        'register-patent',
        [
          Cl.stringAscii('US10234582B2'),
          Cl.stringAscii('Disputed Patent'),
          Cl.stringUtf8('Subject to dispute'),
          Cl.stringAscii('United States'),
          Cl.uint(filingDate),
          Cl.uint(expiryDate),
          Cl.stringAscii('Technology'),
          Cl.stringAscii('QmDisputedHash'),
          Cl.uint(1000000),
          Cl.uint(timestamp)
        ],
        patentOwner1
      );

      const { result } = simnet.callPublicFn(
        'Patent_Licensing',
        'file-dispute',
        [
          Cl.uint(1), // patent-id
          Cl.principal(patentOwner1),
          Cl.stringAscii('Infringement'),
          Cl.stringUtf8('Patent infringement claim with supporting evidence'),
          Cl.stringAscii('QmEvidenceHash123'),
          Cl.uint(disputeTime)
        ],
        licensee1
      );

      expect(result).toBeOk(Cl.uint(1)); // dispute-id
    });

    it('should allow owner to resolve dispute', () => {
      const filingDate = 1704067200;
      const expiryDate = 1893456000;
      const timestamp = 1704067200;
      
      simnet.callPublicFn(
        'Patent_Licensing',
        'register-patent',
        [
          Cl.stringAscii('US10234583B2'),
          Cl.stringAscii('Resolvable Patent'),
          Cl.stringUtf8('Dispute will be resolved'),
          Cl.stringAscii('United States'),
          Cl.uint(filingDate),
          Cl.uint(expiryDate),
          Cl.stringAscii('Technology'),
          Cl.stringAscii('QmResolvableHash'),
          Cl.uint(1000000),
          Cl.uint(timestamp)
        ],
        patentOwner1
      );

      simnet.callPublicFn(
        'Patent_Licensing',
        'file-dispute',
        [
          Cl.uint(1),
          Cl.principal(patentOwner1),
          Cl.stringAscii('Prior Art'),
          Cl.stringUtf8('Found prior art that invalidates patent'),
          Cl.stringAscii('QmPriorArtHash'),
          Cl.uint(1704240000)
        ],
        licensee1
      );

      const { result } = simnet.callPublicFn(
        'Patent_Licensing',
        'resolve-dispute',
        [
          Cl.uint(1), // dispute-id
          Cl.stringUtf8('Dispute resolved in favor of claimant'),
          Cl.uint(1704326400)
        ],
        deployer // Contract owner
      );

      expect(result).toBeOk(Cl.bool(true));
    });
  });

  describe('Patent Management', () => {
    it('should allow owner to toggle licensability', () => {
      const filingDate = 1704067200;
      const expiryDate = 1893456000;
      const timestamp = 1704067200;
      
      simnet.callPublicFn(
        'Patent_Licensing',
        'register-patent',
        [
          Cl.stringAscii('US10234584B2'),
          Cl.stringAscii('Toggle Test'),
          Cl.stringUtf8('Test licensability toggle'),
          Cl.stringAscii('United States'),
          Cl.uint(filingDate),
          Cl.uint(expiryDate),
          Cl.stringAscii('Technology'),
          Cl.stringAscii('QmToggleHash'),
          Cl.uint(1000000),