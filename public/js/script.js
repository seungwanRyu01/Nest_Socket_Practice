const socket = io('/chattings');
// 해당 ID를 통해서 DOM요소를 설정해줌
const getElementById = (id) => document.getElementById(id) || null;

//* get DOM element
const helloQuantumElement = getElementById('hello_quantum');
const chattingBoxElement = getElementById('chatting_box');
const formElement = getElementById('chat_form');
const chatRoomListElement = document.querySelector('.chatRoomList');
const createChatRoomButton = document.querySelector('.createChatRoom');

// * global socket handler
// 추가: 채팅방 생성 시 채팅방 목록 업데이트
socket.on('update_chat_room_list', (rooms) => {
  updateChatRoomList(rooms);
});

// * draw functions
const drawHelloQuantum = (username) =>
  (helloQuantumElement.innerText = `${username}님! 환영합니다!`);

async function helloUser() {
  let username;
  do {
    username = prompt('이름을 입력해주세요!');
  } while (!username || username.trim() === ''); // 빈 값이거나 공백만 있는 경우 다시 입력 요청

  socket.emit('new_user', username, (data) => {
    drawHelloQuantum(data);

    // 사용자 이름을 받아온 후에 채팅방 목록을 요청합니다.
    socket.emit('request_chat_room_list');
  });
}

// 여기 위에 유저 입장시 환영해주는 문구는 다 똑같음!

// 채팅방 생성 요청 처리
function createChatRoom() {
  const roomName = prompt('채팅방 이름을 입력하세요.');
  if (roomName && roomName.trim() !== '') {
    // 서버로 채팅방 생성 요청을 보냅니다.
    socket.emit('create_chat_room', roomName);

    // 채팅방 목록 요청을 추가
    socket.emit('request_chat_room_list');
  }
}

// 추가: 채팅방 목록 업데이트 함수
function updateChatRoomList(rooms) {
  chatRoomListElement.innerHTML = '';

  rooms.forEach((room) => {
    const roomItemElement = document.createElement('div');
    roomItemElement.innerText = room.roomname;
    // 커서를 손가락 모양으로 변경
    roomItemElement.style.cursor = 'pointer';
    roomItemElement.addEventListener('click', () => {
      enterChatRoom(room._id, room.roomname);
    });

    chatRoomListElement.appendChild(roomItemElement);
  });
}

let currentChatRoom = null;
function enterChatRoom(roomId, roomName) {
  // 현재 사용자가 이미 다른 채팅방에 참여 중인 경우, 해당 채팅방을 떠납니다.
  if (currentChatRoom) {
    exitRoom(currentChatRoom);
  }
  // 선택한 채팅방으로 입장 요청을 보냅니다.
  joinAndSetupChatRoom(roomId, roomName);
}

function joinAndSetupChatRoom(roomId, roomName) {
  // 채팅방 입장 요청
  socket.emit('room_join', roomId);

  // 현재 채팅방을 선택한 채팅방으로 설정합니다.
  currentChatRoom = roomId;

  // 입장한 채팅방 이름을 화면에 표시합니다.
  helloQuantumElement.innerText = `채팅방: ${roomName}`;

  // * local socket handler
  socket.on('user_connected', (username) => {
    const message = `${username}님이 들어오셨습니다.`;
    drawNewChat(message);
  });

  socket.on('new_chat', (data) => {
    const { chat, username } = data;
    drawNewChat(`${username}: ${chat}`);
  });

  // * event callback functions
  const handleSubmit = (event) => {
    event.preventDefault();
    // input 텍스트의 value를 받아온다.
    const inputValue = event.target.elements[0].value;
    if (inputValue !== '') {
      // 현재 채팅방의 ID와 채팅 내용을 함께 서버에 전송
      socket.emit('submit_chat', { roomId: currentChatRoom, chat: inputValue });
      // 화면에 그려주기
      drawNewChat(`나 : ${inputValue}`, true);
      event.target.elements[0].value = '';
    }
  };

  const drawNewChat = (message, isMe = false) => {
    const wrapperChatBox = document.createElement('div');
    wrapperChatBox.className = 'clearfix';
    // DOM 요소 삽입
    let chatBox;
    if (!isMe)
      chatBox = `
      <div class='bg-gray-300 w-3/4 mx-4 my-2 p-2 rounded-lg clearfix break-all'>
        ${message}
      </div>
      `;
    else
      chatBox = `
      <div class='bg-white w-3/4 ml-auto mr-4 my-2 p-2 rounded-lg clearfix break-all'>
        ${message}
      </div>
      `;
    wrapperChatBox.innerHTML = chatBox;
    chattingBoxElement.append(wrapperChatBox);
  };

  formElement.addEventListener('submit', handleSubmit);
}

function exitRoom(room) {
  if (!room) return;

  socket.on('disconnect_user', (username) => {
    const message = `${username}님이 퇴장하셨습니다.`;
    drawNewChat(message);
  });

  chattingBoxElement.innerHTML = '';
  chatRoomListElement.innerHTML = '';
  socket.emit('room_exit', room);

  socket.on('disconnect_user', (username) => {
    const message = `${username}님이 퇴장하셨습니다.`;
    drawNewChat(message);
  });
}

function init() {
  helloUser();

  // 추가: "Create Chat Room" 버튼 클릭 시 채팅방 생성 함수 호출
  createChatRoomButton.addEventListener('click', createChatRoom);
  socket.emit('request_chat_room_list');
}

init();
