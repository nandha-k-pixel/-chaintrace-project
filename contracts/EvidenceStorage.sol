// SPDX-License-Identifier: MIT
pragma solidity ^0.8.0;

/**
 * @title EvidenceStorage
 * @dev Stores hashes of verified social media profiles for investigative agencies.
 */
contract EvidenceStorage {
    struct Profile {
        string profileHash;
        string result;
        uint256 timestamp;
        string metadata; // JSON representation of analysis features
        address investigator;
    }

    mapping(string => Profile) public profiles;
    string[] public profileHashes;

    event ProfileRecorded(string indexed profileHash, string result, uint256 timestamp, address investigator);

    /**
     * @dev Records a profile verification result on the blockchain.
     * @param _hash The unique SHA-256 hash of the profile.
     * @param _result "REAL" or "FAKE" prediction result.
     * @param _metadata JSON string of features (followers, following, etc.).
     */
    function addProfile(string memory _hash, string memory _result, string memory _metadata) public {
        require(bytes(profiles[_hash].profileHash).length == 0, "Profile already recorded.");
        
        profiles[_hash] = Profile({
            profileHash: _hash,
            result: _result,
            timestamp: block.timestamp,
            metadata: _metadata,
            investigator: msg.sender
        });
        
        profileHashes.push(_hash);
        emit ProfileRecorded(_hash, _result, block.timestamp, msg.sender);
    }

    /**
     * @dev Retrieves a recorded profile's data.
     */
    function getProfile(string memory _hash) public view returns (Profile memory) {
        return profiles[_hash];
    }
    
    /**
     * @dev Returns total number of recorded profiles.
     */
    function getProfileCount() public view returns (uint256) {
        return profileHashes.length;
    }

    /**
     * @dev Returns all profile hashes recorded.
     */
    function getAllHashes() public view returns (string[] memory) {
        return profileHashes;
    }
}
