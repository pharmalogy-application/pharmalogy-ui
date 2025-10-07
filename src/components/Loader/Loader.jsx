import React from "react";
import styled, { css } from "styled-components";

const Loader = ({ isComponentSpecific = false }) => {
  return (
    <StyledWrapper isComponentSpecific={isComponentSpecific}>
      <div className="loader-container">
        <div className="loader-dot" />
        <div className="loader-dot" />
        <div className="loader-dot" />
        <div className="loader-dot" />
      </div>
    </StyledWrapper>
  );
};

const StyledWrapper = styled.div`
  ${(props) =>
    props.isComponentSpecific
      ? css`
          display: flex;
          align-items: center;
          justify-content: center;
          width: 100%;
          height: 100%;
        `
      : css`
          position: fixed;
          top: 0;
          left: 0;
          width: 100vw;
          height: 100vh;
          display: flex;
          align-items: center;
          justify-content: center;
          background-color: rgba(
            255,
            255,
            255,
            0.7
          ); /* Optional: slight overlay */
          z-index: 9999;
        `}

  .loader-container {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 3.75em; /* 60px */
  }

  .loader-dot {
    height: 0.8125em; /* 13px */
    width: 1.25em; /* 20px */
    margin-right: 0.625em; /* 10px */
    border-radius: 0.625em; /* 10px */
    background-color: #721a8f;
    animation: loaderpulse 1.5s infinite ease-in-out;
  }

  .loader-dot:last-child {
    margin-right: 0;
  }

  .loader-dot:nth-child(1) {
    animation-delay: -0.1875s;
  }

  .loader-dot:nth-child(2) {
    animation-delay: -0.0625s;
  }

  .loader-dot:nth-child(3) {
    animation-delay: 0.0625s;
  }

  @keyframes loaderpulse {
    0% {
      transform: scale(0.8);
      background-color: #d7b3fc;
      box-shadow: 0 0 0 0 rgb(196 178 252 / 70%);
    }
    50% {
      transform: scale(1.2);
      background-color: #70198e;
      box-shadow: 0 0 0 0.625em rgba(178, 212, 252, 0); /* 10px */
    }
    100% {
      transform: scale(0.8);
      background-color: #d7b3fc;
      box-shadow: 0 0 0 0 rgb(196 178 252 / 70%);
    }
  }
`;

export default Loader;

// Note: When using isComponentSpecific, make sure the parent container has a fixed height or layout context for centering to work effectively.
